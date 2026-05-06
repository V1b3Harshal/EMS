// src/components/add-New-Employee/QualificationsForm.tsx
"use client";

import React from "react";
import { useFormContext, useFieldArray, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { OnboardingData } from "@/utils/onboarding-schema";

import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

const QualificationsForm: React.FC = () => {
  const { register, control, formState: { errors } } = useFormContext<OnboardingData>();

  const { fields: qFields, append: qAppend, remove: qRemove } = useFieldArray({
    control,
    name: "qualifications"
  });

  const { fields: eFields, append: eAppend, remove: eRemove } = useFieldArray({
    control,
    name: "experiences"
  });

  return (
    <div className="space-y-12">
      {/* Education Matrix */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <FusionSectionHeader
            icon="ph:student-bold"
            title="Academic Credentials"
            description="Education & credentials verification."
          />
          <Button 
            type="button"
            onClick={() => qAppend({ name: "", level: "", institution: "", startDate: "", endDate: "" })} 
            className="h-9 px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
          >
             <Icon icon="ph:plus-bold" /> Add Artifact
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6">
           <AnimatePresence mode="popLayout">
              {qFields.map((field, i) => (
                <motion.div 
                  key={field.id} 
                  layout 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, scale: 0.95 }} 
                  className="p-6 rounded-[2rem] bg-card border border-border/50 group relative shadow-sm"
                >
                   <button 
                     type="button"
                     onClick={() => qRemove(i)} 
                     className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                   >
                      <Icon icon="ph:trash-bold" className="text-sm" />
                   </button>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FusionInput
                        label="Credential Name"
                        required
                        {...register(`qualifications.${i}.name`)}
                        error={errors.qualifications?.[i]?.name?.message}
                      />
                      <Controller name={`qualifications.${i}.level`} control={control} render={({ field }) => (
                        <FusionSelect
                          label="Qualification Level"
                          required
                          value={field.value}
                          onValueChange={field.onChange}
                          options={["Schooling", "Graduate", "Masters", "Doctorate", "Other"]}
                          error={errors.qualifications?.[i]?.level?.message}
                        />
                      )} />
                      <FusionInput
                        label="Issuing Institution"
                        required
                        {...register(`qualifications.${i}.institution`)}
                        error={errors.qualifications?.[i]?.institution?.message}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <FusionInput
                          label="Commence"
                          required
                          type="date"
                          {...register(`qualifications.${i}.startDate`)}
                          error={errors.qualifications?.[i]?.startDate?.message}
                        />
                        <FusionInput
                          label="Conclude"
                          required
                          type="date"
                          {...register(`qualifications.${i}.endDate`)}
                          error={errors.qualifications?.[i]?.endDate?.message}
                        />
                      </div>
                   </div>
                </motion.div>
              ))}
           </AnimatePresence>
           {!qFields.length && (
             <div className="text-center py-10 rounded-[2rem] bg-muted/20 border border-border/30 border-dashed">
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/30">No academic artifacts synchronized</p>
             </div>
           )}
        </div>
      </div>

      {/* Experience History */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <FusionSectionHeader
            icon="ph:briefcase-bold"
            title="Professional Lineage"
            description="Career progression & experience history."
          />
          <Button 
            type="button"
            onClick={() => eAppend({ jobTitle: "", company: "", startDate: "", endDate: "", description: "" })} 
            className="h-9 px-5 rounded-lg bg-accent text-accent-foreground hover:bg-accent/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
          >
             <Icon icon="ph:plus-bold" /> Record Lineage
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6">
           <AnimatePresence mode="popLayout">
              {eFields.map((field, i) => (
                <motion.div 
                  key={field.id} 
                  layout 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, scale: 0.95 }} 
                  className="p-6 rounded-[2rem] bg-muted/30 border border-border/50 group relative"
                >
                   <button 
                     type="button"
                     onClick={() => eRemove(i)} 
                     className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                   >
                      <Icon icon="ph:trash-bold" className="text-sm" />
                   </button>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FusionInput
                        label="Professional Title"
                        required
                        {...register(`experiences.${i}.jobTitle`)}
                        error={errors.experiences?.[i]?.jobTitle?.message}
                      />
                      <FusionInput
                        label="Organization"
                        required
                        {...register(`experiences.${i}.company`)}
                        error={errors.experiences?.[i]?.company?.message}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <FusionInput
                          label="Start Period"
                          required
                          type="date"
                          {...register(`experiences.${i}.startDate`)}
                          error={errors.experiences?.[i]?.startDate?.message}
                        />
                        <FusionInput
                          label="End Period"
                          type="date"
                          {...register(`experiences.${i}.endDate`)}
                          error={errors.experiences?.[i]?.endDate?.message}
                        />
                      </div>
                      <FusionInput
                        label="Mission Summary"
                        {...register(`experiences.${i}.description`)}
                        error={errors.experiences?.[i]?.description?.message}
                      />
                   </div>
                </motion.div>
              ))}
           </AnimatePresence>
           {!eFields.length && (
             <div className="text-center py-10 rounded-[2rem] bg-muted/20 border border-border/30 border-dashed">
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/30">No professional lineage artifacts discovered</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default QualificationsForm;
