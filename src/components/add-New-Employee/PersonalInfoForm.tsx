// src/components/add-New-Employee/PersonalInfoForm.tsx
"use client";

import React, { useState } from "react";
import { useFormContext, Controller, useFieldArray, useWatch } from "react-hook-form";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { OnboardingData } from "@/utils/onboarding-schema";
import { cn } from "@/lib/utils";
import { validateFile } from "@/utils/fusion-file-utils";
import { sileo } from "sileo";

import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";
import { Button } from "@/components/ui/button";

export default function PersonalInfoForm() {
  const { register, control, watch, setValue, formState: { errors } } = useFormContext<OnboardingData>();
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { fields: emergencyFields, append, remove } = useFieldArray({
    control,
    name: "emergencyContacts"
  });

  const profileImageUrl = watch("profileImageUrl");
  const sameAsResidential = useWatch({ control, name: "sameAsResidential" });
  const residentialAddress = useWatch({ control, name: "residentialAddress" });

  const handleImageUpload = (file: File) => {
    if (!file) return;
    
    const validation = validateFile(file, "image");
    if (validation.error) {
      sileo.error({ title: "File Error", description: validation.error });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setProfilePreview(previewUrl);
    setValue("profileImageUrl", previewUrl, { shouldDirty: true });
  };

  React.useEffect(() => {
    if (sameAsResidential && residentialAddress) {
      setValue("permanentAddress", residentialAddress, { shouldValidate: true, shouldDirty: true });
    }
  }, [sameAsResidential, residentialAddress, setValue]);

  const handleAddressSync = (checked: boolean) => {
    setValue("sameAsResidential", checked);
  };

  return (
    <div className="space-y-10">
      {/* Identity Profile Section */}
      <div className="flex flex-col md:flex-row items-center gap-10 pb-10 border-b border-border">
        <div className="relative group">
          <div className="h-32 w-32 rounded-[2rem] bg-muted border border-border overflow-hidden shadow-inner flex items-center justify-center transition-all duration-500 group-hover:shadow-md">
            {profilePreview || profileImageUrl ? (
              <img src={profilePreview || (profileImageUrl as string)} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <Icon icon="ph:user-bold" className="text-4xl text-muted-foreground/40" />
            )}
            
            <label className="absolute inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-300 rounded-[2rem]">
              <input 
                id="profileImageInput"
                type="file" 
                className="hidden" 
                accept="image/*" 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleImageUpload(file);
                  }
                }} 
                disabled={loading} 
              />
              <Icon icon={loading ? "ph:spinner-gap-bold" : "ph:camera-bold"} className={cn("text-2xl text-primary-foreground", loading && "animate-spin")} />
            </label>
          </div>
          <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-lg bg-accent text-accent-foreground flex items-center justify-center shadow-md border border-accent/20">
             <Icon icon="ph:fingerprint-bold" className="text-lg" />
          </div>
        </div>

        <div className="space-y-1.5 text-center md:text-left">
           <h3 className="text-2xl md:text-3xl font-black tracking-tight text-foreground leading-none">{watch("firstName") || "New"} {watch("lastName") || "Employee"}</h3>
           <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 justify-center md:justify-start">
              <Icon icon="ph:identification-card-bold" className="text-primary text-sm" />
              Onboarding Process Initialized
           </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Core Identity Registry */}
        <div className="space-y-6">
          <FusionSectionHeader icon="ph:identification-badge-bold" title="Personal Details" description="Basic information about the employee." />
          
          <div className="grid gap-4 md:gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
              <FusionInput label="First Name" {...register("firstName")} error={errors.firstName?.message} required />
              <FusionInput label="Last Name" {...register("lastName")} error={errors.lastName?.message} required />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
              <FusionInput label="Email" type="email" {...register("email")} error={errors.email?.message} required />
              <FusionInput label="Phone" {...register("phoneNumber")} error={errors.phoneNumber?.message} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
              <Controller
                name="gender"
                control={control}
                render={({ field }) => (
                  <FusionSelect
                    label="Gender"
                    options={["M", "F", "Other"]}
                    value={field.value || ""}
                    onValueChange={field.onChange}
                    error={errors.gender?.message}
                    required
                  />
                )}
              />
              <FusionInput 
                label="Date of Birth" 
                type="date" 
                {...register("dob")} 
                value={watch("dob") ? new Date(watch("dob")).toISOString().split('T')[0] : ""}
                error={errors.dob?.message} 
                required 
              />
            </div>
          </div>
        </div>

        {/* Localization Registry */}
        <div className="space-y-6">
          <FusionSectionHeader 
            icon="ph:globe-stand-bold" 
            title="Address Information" 
            description="Residential and permanent address details." 
            rightElement={(
              <button 
                type="button"
                onClick={() => handleAddressSync(!sameAsResidential)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted border border-border hover:bg-card transition-all"
              >
                <div className={cn("h-4 w-4 rounded border flex items-center justify-center transition-all", sameAsResidential ? "bg-primary border-primary text-primary-foreground" : "border-border")}>
                   {sameAsResidential && <Icon icon="ph:check-bold" className="text-[10px]" />}
                </div>
                <span className="text-[0.55rem] font-black uppercase tracking-widest text-muted-foreground">Same as residential</span>
              </button>
            )}
          />

          <div className="space-y-6">
             <div className="p-4 md:p-6 rounded-2xl md:rounded-[2rem] bg-muted/30 border border-border/50 space-y-4">
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Current Address</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                   <FusionInput label="Flat / House No" {...register("residentialAddress.flat")} error={errors.residentialAddress?.flat?.message} />
                   <FusionInput label="Street" {...register("residentialAddress.street")} error={errors.residentialAddress?.street?.message} />
                   <FusionInput label="City" {...register("residentialAddress.city")} error={errors.residentialAddress?.city?.message} />
                   <FusionInput label="District" {...register("residentialAddress.district")} error={errors.residentialAddress?.district?.message} />
                   <FusionInput label="State" {...register("residentialAddress.state")} error={errors.residentialAddress?.state?.message} />
                   <FusionInput label="PIN" {...register("residentialAddress.pin")} error={errors.residentialAddress?.pin?.message} />
                </div>
             </div>

             {!sameAsResidential && (
               <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 md:p-6 rounded-2xl md:rounded-[2rem] bg-card border border-border space-y-4">
                  <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Permanent Address</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                     <FusionInput label="Flat / House No" {...register("permanentAddress.flat")} />
                     <FusionInput label="Street" {...register("permanentAddress.street")} />
                     <FusionInput label="City" {...register("permanentAddress.city")} />
                     <FusionInput label="District" {...register("permanentAddress.district")} />
                     <FusionInput label="State" {...register("permanentAddress.state")} />
                     <FusionInput label="PIN" {...register("permanentAddress.pin")} />
                  </div>
               </motion.div>
             )}
          </div>
        </div>
      </div>

      {/* Emergency Registry */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <FusionSectionHeader icon="ph:shield-warning-bold" title="Emergency Contacts" description="Contact details for emergencies." />
          <Button 
            type="button" 
            onClick={() => append({ name: "", relationship: "", phoneNumber: "", email: "" })}
            className="h-9 px-4 md:px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
          >
            <Icon icon="ph:plus-bold" /> <span className="hidden sm:inline">Add Contact</span><span className="sm:hidden">Add</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {emergencyFields.map((field, idx) => (
              <motion.div 
                key={field.id} 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }} 
                exit={{ opacity: 0, scale: 0.95 }} 
                className="p-6 rounded-[2rem] bg-card border border-border/50 relative group shadow-sm"
              >
                <button 
                  type="button"
                  onClick={() => remove(idx)} 
                  className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                >
                  <Icon icon="ph:trash-bold" className="text-sm" />
                </button>
                <div className="space-y-4">
                  <FusionInput label="Contact Name" {...register(`emergencyContacts.${idx}.name`)} error={(errors.emergencyContacts as any)?.[idx]?.name?.message} />
                  <div className="grid grid-cols-2 gap-4">
                    <FusionInput label="Relationship" {...register(`emergencyContacts.${idx}.relationship`)} />
                    <FusionInput label="Phone" {...register(`emergencyContacts.${idx}.phoneNumber`)} />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {!emergencyFields.length && (
            <div className="col-span-full py-10 text-center rounded-[2rem] border border-dashed border-border/50 bg-muted/20">
               <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/30">No emergency contacts added yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
