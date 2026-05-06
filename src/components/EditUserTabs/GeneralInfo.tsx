// src/components/EditUserTabs/GeneralInfo.tsx
"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { useFormContext, Controller, useWatch, useFieldArray } from "react-hook-form";
import { OnboardingData } from "@/utils/onboarding-schema";
import { cn } from "@/lib/utils";
import { sileo } from "sileo";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

interface PersonalInfoFormProps {
  userUsername?: string;
  isEditMode: boolean;
}

export default function PersonalInfoForm({
  userUsername,
  isEditMode,
}: PersonalInfoFormProps) {
  const { register, watch, setValue, control, formState: { errors } } = useFormContext<OnboardingData>();
  const [syncing, setSyncing] = useState(false);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);

  const { fields: emergencyFields, append, remove } = useFieldArray({
    control,
    name: "emergencyContacts"
  });

  const handleProfileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // High-Fidelity Preview
    const previewUrl = URL.createObjectURL(file);
    setProfilePreview(previewUrl);

    if (isEditMode && userUsername) {
      setSyncing(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "PROFILE_PHOTO");
      formData.append("username", userUsername);

      try {
        const res = await fetch("/api/registry/sync", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Identity synchronization failure");
        const data = await res.json();

        setValue("profileImageUrl", data.url, { shouldDirty: true });
        sileo.success({ title: "Identity Synchronized", description: "Profile artifact has been committed to the registry." });
      } catch (err: any) {
        sileo.error({ title: "Synchronization Error", description: err.message });
      } finally {
        setSyncing(false);
      }
    } else {
      setValue("profileImageUrl", previewUrl, { shouldDirty: true });
    }
  };

  const sameAsResidential = useWatch({ control, name: "sameAsResidential" });
  const permanentAddress = useWatch({ control, name: "permanentAddress" });

  const [securityModal, setSecurityModal] = useState<{ type: "RESET_PASSWORD" | "UPDATE_EMAIL" | null }>({ type: null });
  const [newEmailValue, setNewEmailValue] = useState("");
  const [isSecuritySyncing, setIsSecuritySyncing] = useState(false);

  const handleSecurityAction = async () => {
    if (!securityModal.type || !userUsername) return;
    
    setIsSecuritySyncing(true);
    try {
      const res = await fetch("/api/users/securityUpdate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: securityModal.type,
          username: userUsername,
          newEmail: securityModal.type === "UPDATE_EMAIL" ? newEmailValue : undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Security protocol synchronization failure");
      }

      sileo.success({ 
        title: "Security Artifact Dispatched", 
        description: securityModal.type === "RESET_PASSWORD" 
          ? "A new security key has been dispatched to the current registry email."
          : "Registry email updated and new credentials dispatched to the new artifact."
      });

      if (securityModal.type === "UPDATE_EMAIL") {
        setValue("email", newEmailValue);
      }
      
      setSecurityModal({ type: null });
      setNewEmailValue("");
    } catch (err: any) {
      sileo.error({ title: "Security protocol error", description: err.message });
    } finally {
      setIsSecuritySyncing(false);
    }
  };

  React.useEffect(() => {
    if (sameAsResidential && isEditMode && permanentAddress) {
      setValue("residentialAddress", permanentAddress, { shouldValidate: true, shouldDirty: true });
    }
  }, [sameAsResidential, permanentAddress, setValue, isEditMode]);

  const handleAddressSync = (checked: boolean) => {
    if (isEditMode) setValue("sameAsResidential", checked);
  };

  return (
    <div className="space-y-12">
      {/* Identity Profile Section */}
      <div className="flex flex-col md:flex-row items-center gap-10 pb-10 border-b border-border">
        <div className="relative group">
          <div className="h-32 w-32 rounded-[2rem] bg-muted border border-border overflow-hidden shadow-inner flex items-center justify-center transition-all duration-500 group-hover:shadow-md">
            {watch("profileImageUrl") || profilePreview ? (
              <img src={watch("profileImageUrl") || profilePreview!} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <Icon icon="ph:user-bold" className="text-4xl text-muted-foreground/40" />
            )}

            {isEditMode && (
              <label className="absolute inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-300 rounded-[2rem]">
                <input id="pfp-upload-input" type="file" className="hidden" onChange={handleProfileUpload} disabled={syncing} />
                <Icon icon={syncing ? "ph:spinner-gap-bold" : "ph:camera-bold"} className={cn("text-2xl text-primary-foreground", syncing && "animate-spin")} />
              </label>
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-lg bg-accent text-accent-foreground flex items-center justify-center shadow-md border border-accent/20">
            <Icon icon="ph:fingerprint-bold" className="text-lg" />
          </div>
        </div>

        <div className="space-y-1.5 text-center md:text-left">
          <h3 className="text-2xl font-black tracking-tight text-foreground leading-none">{watch("firstName") || "Personnel"} {watch("lastName") || "Profile"}</h3>
          <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 justify-center md:justify-start">
            <Icon icon="ph:identification-card-bold" className="text-primary text-sm" />
            ID: {userUsername || "EMS SYSTEM REGISTRY"}
          </p>
        </div>
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Identity & Security Registry (Left Side) */}
        <div className="space-y-6">
          <FusionSectionHeader icon="ph:identification-badge-bold" title="Personnel Registry" description="Primary identification & security artifacts." />
          
          <div className="space-y-6">
            {/* Personnel Artifacts Card (Primary Identity) */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 rounded-[2rem] bg-card border border-border space-y-4 shadow-sm">
               <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Personnel Artifacts</p>
               <div className="grid grid-cols-2 gap-4">
                  <FusionInput label="First Name" {...register("firstName")} disabled={!isEditMode} error={errors.firstName?.message} required />
                  <FusionInput label="Last Name" {...register("lastName")} disabled={!isEditMode} error={errors.lastName?.message} required />
                  <FusionInput label="Phone" {...register("phoneNumber")} disabled={!isEditMode} error={errors.phoneNumber?.message} required />
                  <Controller
                    name="gender"
                    control={control}
                    render={({ field }) => (
                      <FusionSelect
                        label="Gender"
                        options={["M", "F", "Other"]}
                        value={field.value || ""}
                        onValueChange={field.onChange}
                        disabled={!isEditMode}
                        error={errors.gender?.message}
                        required
                      />
                    )}
                  />
                  <FusionInput label="Date of Birth" type="date" {...register("dob")} disabled={!isEditMode} error={errors.dob?.message} required />
                  <FusionInput label="Blood Group" {...register("bloodGroup")} disabled={!isEditMode} placeholder="e.g. O+ve" error={errors.bloodGroup?.message} />
               </div>
            </motion.div>

            {/* Sovereignty & Security Card (Nationality + Reset Protocols) */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 rounded-[2rem] bg-card border border-border space-y-6 shadow-sm relative overflow-hidden">
               <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Sovereignty & Security</p>
               
               <div className="space-y-6">
                  <div className="grid grid-cols-1">
                     <FusionInput label="Nationality" {...register("nationality")} disabled={!isEditMode} error={errors.nationality?.message} />
                  </div>

                  <div className="space-y-4 pt-2">
                     <div className="p-4 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between">
                        <div className="space-y-1">
                           <p className="text-[0.55rem] font-black uppercase tracking-widest text-muted-foreground/60">Authorized Identifier</p>
                           <p className="text-xs font-black tracking-tight text-foreground">{watch("email")}</p>
                        </div>
                        <Icon icon="ph:lock-key-bold" className="text-accent/40 text-xl" />
                     </div>

                     <div className="flex items-center gap-3">
                        <Button 
                          type="button" 
                          variant="ghost"
                          onClick={() => setSecurityModal({ type: "RESET_PASSWORD" })}
                          className="flex-1 h-12 rounded-xl border border-border font-black uppercase tracking-widest text-[0.55rem] hover:bg-destructive/5 hover:text-destructive hover:border-destructive/20 transition-all"
                        >
                           Reset Access Key
                        </Button>
                        <Button 
                          type="button" 
                          onClick={() => setSecurityModal({ type: "UPDATE_EMAIL" })}
                          className="flex-1 h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-black uppercase tracking-widest text-[0.55rem] shadow-sm"
                        >
                           Update Email
                        </Button>
                     </div>
                  </div>
               </div>
            </motion.div>
          </div>
        </div>

        {/* Localization Registry */}
        <div className="space-y-6">
          <FusionSectionHeader
            icon="ph:globe-stand-bold"
            title="Localization"
            description="Geographic residency protocols."
          />

          <div className="space-y-6">
            {/* Permanent Matrix (Source of Truth) */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 rounded-[2rem] bg-card border border-border space-y-4 shadow-sm">
              <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Permanent Matrix</p>
              <div className="grid grid-cols-2 gap-4">
                <FusionInput label="Flat/Node" {...register("permanentAddress.flat")} disabled={!isEditMode} error={errors.permanentAddress?.flat?.message} />
                <FusionInput label="Street" {...register("permanentAddress.street")} disabled={!isEditMode} error={errors.permanentAddress?.street?.message} />
                <FusionInput label="City" {...register("permanentAddress.city")} disabled={!isEditMode} error={errors.permanentAddress?.city?.message} />
                <FusionInput label="District" {...register("permanentAddress.district")} disabled={!isEditMode} error={errors.permanentAddress?.district?.message} />
                <FusionInput label="State" {...register("permanentAddress.state")} disabled={!isEditMode} error={errors.permanentAddress?.state?.message} />
                <FusionInput label="PIN" {...register("permanentAddress.pin")} disabled={!isEditMode} error={errors.permanentAddress?.pin?.message} />
              </div>
            </motion.div>

            {/* Residential Registry (Mirrored/Temporary) */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("p-6 rounded-[2rem] bg-muted/30 border border-border/50 space-y-4 transition-all duration-500", sameAsResidential && "opacity-60")}>
              <div className="flex items-center justify-between ml-2">
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/60">Residential Registry</p>
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => handleAddressSync(!sameAsResidential)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-background border border-border hover:bg-card transition-all"
                  >
                    <div className={cn("h-4 w-4 rounded border flex items-center justify-center transition-all", sameAsResidential ? "bg-primary border-primary text-primary-foreground" : "border-border")}>
                      {sameAsResidential && <Icon icon="ph:check-bold" className="text-[10px]" />}
                    </div>
                    <span className="text-[0.55rem] font-black uppercase tracking-widest text-muted-foreground">Mirror Permanent</span>
                  </button>
                )}
                {!isEditMode && sameAsResidential && (
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    <Icon icon="ph:link-bold" className="text-[10px]" />
                    <span className="text-[0.5rem] font-black uppercase tracking-widest">Synced</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FusionInput label="Flat/Node" {...register("residentialAddress.flat")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.flat?.message} />
                <FusionInput label="Street" {...register("residentialAddress.street")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.street?.message} />
                <FusionInput label="City" {...register("residentialAddress.city")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.city?.message} />
                <FusionInput label="District" {...register("residentialAddress.district")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.district?.message} />
                <FusionInput label="State" {...register("residentialAddress.state")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.state?.message} />
                <FusionInput label="PIN" {...register("residentialAddress.pin")} disabled={!isEditMode || sameAsResidential} error={errors.residentialAddress?.pin?.message} />
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="pt-10 border-t border-border/50 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-7 w-7 rounded-lg bg-destructive/10 flex items-center justify-center text-destructive border border-destructive/20">
                <Icon icon="ph:shield-warning-bold" className="text-sm" />
              </div>
              <h3 className="text-xl font-black tracking-tight text-foreground uppercase tracking-widest">Emergency Protocols</h3>
            </div>
            <p className="text-[0.6rem] font-bold text-muted-foreground uppercase tracking-widest ml-10">Crisis contact synchronization.</p>
          </div>
          {isEditMode && (
            <Button
              type="button"
              onClick={() => append({ name: "", relationship: "", phoneNumber: "", email: "" })}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
            >
              <Icon icon="ph:plus-bold" /> Initialize Contact
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {emergencyFields.map((field: any, idx: number) => (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-6 rounded-[2rem] bg-card border border-border/50 relative group shadow-sm"
              >
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                  >
                    <Icon icon="ph:trash-bold" className="text-sm" />
                  </button>
                )}
                <div className="space-y-4">
                  <FusionInput label="Contact Name" {...register(`emergencyContacts.${idx}.name`)} disabled={!isEditMode} error={(errors.emergencyContacts as any)?.[idx]?.name?.message} />
                  <div className="grid grid-cols-2 gap-4">
                    <FusionInput label="Relationship" {...register(`emergencyContacts.${idx}.relationship`)} disabled={!isEditMode} />
                    <FusionInput label="Phone" {...register(`emergencyContacts.${idx}.phoneNumber`)} disabled={!isEditMode} />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {!emergencyFields.length && (
            <div className="col-span-full py-10 text-center rounded-[2rem] border border-dashed border-border/50 bg-muted/20">
              <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/30">No emergency artifacts discovered</p>
            </div>
          )}
        </div>
      </div>
      <Dialog open={!!securityModal.type} onOpenChange={() => setSecurityModal({ type: null })}>
        <DialogContent className="rounded-[2.5rem] border-border bg-card shadow-2xl p-10 max-w-lg">
           <DialogHeader className="space-y-4">
              <div className="h-16 w-16 rounded-[1.5rem] bg-accent/10 flex items-center justify-center text-accent border border-accent/20 mb-2">
                 <Icon icon={securityModal.type === "RESET_PASSWORD" ? "ph:key-bold" : "ph:envelope-simple-bold"} className="text-3xl" />
              </div>
              <DialogTitle className="text-3xl font-black tracking-tighter">
                {securityModal.type === "RESET_PASSWORD" ? "Reset Security Key?" : "Update Registry Email?"}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground font-bold text-sm leading-relaxed uppercase tracking-wider">
                {securityModal.type === "RESET_PASSWORD" 
                  ? "This will generate a new temporary password and dispatch it to the current email artifact."
                  : "Updating the email will reset the password and dispatch new credentials to the new email address."}
              </DialogDescription>
           </DialogHeader>

           {securityModal.type === "UPDATE_EMAIL" && (
             <div className="mt-8 space-y-4">
                <FusionInput 
                  label="New Registry Email" 
                  placeholder="enter.new@email.com" 
                  value={newEmailValue}
                  onChange={(e) => setNewEmailValue(e.target.value)}
                  required
                />
             </div>
           )}

           <div className="flex items-center gap-4 mt-10">
              <Button disabled={isSecuritySyncing} onClick={() => setSecurityModal({ type: null })} variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[0.6rem] border border-border">Abort</Button>
              <Button 
                disabled={isSecuritySyncing || (securityModal.type === "UPDATE_EMAIL" && !newEmailValue)} 
                onClick={handleSecurityAction} 
                className="flex-1 h-14 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.6rem] shadow-lg flex items-center justify-center gap-2"
              >
                 {isSecuritySyncing ? <Icon icon="ph:spinner-gap-bold" className="text-lg animate-spin" /> : "Authorize Change"}
              </Button>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
