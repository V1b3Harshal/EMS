// src/components/EditUserTabs/Qualifications.tsx
"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { useFormContext, useFieldArray, Controller } from "react-hook-form";
import { OnboardingData } from "@/utils/onboarding-schema";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

interface QualificationsFormProps {
  isEditMode: boolean;
}

export default function QualificationsForm({
  isEditMode,
}: QualificationsFormProps) {
  const { register, control, formState: { errors } } = useFormContext<OnboardingData>();

  const { fields: qualFields, append: appendQual, remove: removeQual } = useFieldArray({
    control,
    name: "qualifications",
  });

  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({
    control,
    name: "experiences",
  });

  return (
    <div className="space-y-12">
      {/* Credentials Registry */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <FusionSectionHeader 
            icon="ph:student-bold" 
            title="Academic Credentials" 
            description="Verified educational artifacts." 
          />
          {isEditMode && (
            <Button 
              type="button" 
              onClick={() => appendQual({ name: "", level: "", institution: "", startDate: "", endDate: "" })}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
            >
              <Icon icon="ph:plus-bold" /> Add Artifact
            </Button>
          )}
        </div>

        <div className="grid gap-6">
          <AnimatePresence>
            {qualFields.map((field, index) => (
              <motion.div 
                key={field.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-8 rounded-[2.5rem] bg-card border border-border/50 relative group shadow-sm"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <FusionInput
                    label="Registry Name"
                    {...register(`qualifications.${index}.name` as any)}
                    disabled={!isEditMode}
                    error={(errors.qualifications as any)?.[index]?.name?.message}
                    required
                  />
                  <Controller
                    name={`qualifications.${index}.level` as any}
                    control={control}
                    render={({ field }) => (
                      <FusionSelect
                        label="Registry Level"
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!isEditMode}
                        options={["High School", "Diploma", "Graduate", "Post-Graduate", "Doctorate"]}
                        error={(errors.qualifications as any)?.[index]?.level?.message}
                        required
                      />
                    )}
                  />
                  <FusionInput
                    label="Issuing Authority"
                    {...register(`qualifications.${index}.institution` as any)}
                    disabled={!isEditMode}
                    error={(errors.qualifications as any)?.[index]?.institution?.message}
                    required
                  />
                  <div className="grid grid-cols-2 gap-4">
                     <FusionInput label="Epoch Start" type="date" {...register(`qualifications.${index}.startDate` as any)} disabled={!isEditMode} error={(errors.qualifications as any)?.[index]?.startDate?.message} required />
                     <FusionInput label="Epoch End" type="date" {...register(`qualifications.${index}.endDate` as any)} disabled={!isEditMode} error={(errors.qualifications as any)?.[index]?.endDate?.message} required />
                  </div>
                </div>

                {isEditMode && (
                  <button 
                    type="button"
                    onClick={() => removeQual(index)}
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110"
                  >
                    <Icon icon="ph:trash-bold" className="text-sm" />
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {!qualFields.length && (
             <div className="text-center py-10 rounded-[2.5rem] bg-muted/20 border border-border/30 border-dashed">
                <p className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground/40">No academic artifacts synchronized</p>
             </div>
          )}
        </div>
      </div>

      {/* Professional Lineage */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <FusionSectionHeader 
            icon="ph:briefcase-bold" 
            title="Professional Lineage" 
            description="Historical deployment artifacts." 
          />
          {isEditMode && (
            <Button 
              type="button" 
              onClick={() => appendExp({ company: "", jobTitle: "", startDate: "", endDate: "", description: "" })}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.55rem] flex items-center gap-2"
            >
              <Icon icon="ph:plus-bold" /> Record Lineage
            </Button>
          )}
        </div>

        <div className="grid gap-6">
          <AnimatePresence>
            {expFields.map((field, index) => (
              <motion.div 
                key={field.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-8 rounded-[2.5rem] bg-muted/30 border border-border/50 relative group shadow-sm"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <FusionInput
                    label="Node Name"
                    {...register(`experiences.${index}.company` as any)}
                    disabled={!isEditMode}
                    error={(errors.experiences as any)?.[index]?.company?.message}
                    required
                  />
                  <FusionInput
                    label="Deployment Role"
                    {...register(`experiences.${index}.jobTitle` as any)}
                    disabled={!isEditMode}
                    error={(errors.experiences as any)?.[index]?.jobTitle?.message}
                    required
                  />
                  <div className="grid grid-cols-2 gap-4">
                     <FusionInput label="Epoch Start" type="date" {...register(`experiences.${index}.startDate` as any)} disabled={!isEditMode} error={(errors.experiences as any)?.[index]?.startDate?.message} required />
                     <FusionInput label="Epoch End" type="date" {...register(`experiences.${index}.endDate` as any)} disabled={!isEditMode} error={(errors.experiences as any)?.[index]?.endDate?.message} required />
                  </div>
                  <FusionInput
                    label="Mission Summary"
                    {...register(`experiences.${index}.description` as any)}
                    disabled={!isEditMode}
                    error={(errors.experiences as any)?.[index]?.description?.message}
                    required
                  />
                </div>

                {isEditMode && (
                  <button 
                    type="button"
                    onClick={() => removeExp(index)}
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110"
                  >
                    <Icon icon="ph:trash-bold" className="text-sm" />
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
           {!expFields.length && (
             <div className="text-center py-10 rounded-[2.5rem] bg-muted/20 border border-border/30 border-dashed">
                <p className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-muted-foreground/40">No professional lineage artifacts discovered</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
