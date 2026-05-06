// src/components/EditUserTabs/JobDetails.tsx
"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { useFormContext, Controller } from "react-hook-form";
import { OnboardingData } from "@/utils/onboarding-schema";
import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

interface JobDetailsFormProps {
  currentUserRole: string;
  isEditMode: boolean;
}

export default function JobDetailsForm({
  currentUserRole,
  isEditMode,
}: JobDetailsFormProps) {
  const { register, control, formState: { errors } } = useFormContext<OnboardingData>();
  const isAdmin = currentUserRole === "ADMIN" || currentUserRole === "HR";

  return (
    <div className="space-y-12">
      {/* Operational Assignment Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          <FusionSectionHeader 
            icon="ph:briefcase-bold" 
            title="Operational Assignment" 
            description="Core role & structural positioning." 
          />
          
          <div className="grid gap-5">
            <Controller
              name="department"
              control={control}
              render={({ field }) => (
                <FusionSelect
                  label="Division"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!isEditMode || !isAdmin}
                  options={["Software", "Hardware", "Production", "HR", "Admin"]}
                  error={errors.department?.message}
                  required
                />
              )}
            />

            <Controller
              name="position"
              control={control}
              render={({ field }) => (
                <FusionSelect
                  label="Registry Designation"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!isEditMode || !isAdmin}
                  options={["Software_Development_Engineer", "Embedded_Software_Development_Engineer", "Hardware_Engineer", "Chief_Technology_Officer", "Chief_Executive_Officer", "Project_Manager"]}
                  error={errors.position?.message}
                  required
                />
              )}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <FusionSelect
                  label="Privilege Tier"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!isEditMode || !isAdmin}
                  options={["EMPLOYEE", "HR", "ADMIN"]}
                  error={errors.role?.message}
                  required
                />
              )}
            />
          </div>
        </div>

        {/* Temporal & Spatial Parameters */}
        <div className="space-y-6">
          <FusionSectionHeader 
            icon="ph:globe-stand-bold" 
            title="Deployment Context" 
            description="Temporal & spatial registry artifacts." 
          />
          
          <div className="grid gap-5">
            <FusionInput
              label="Epoch Induction"
              type="date"
              {...register("joiningDate")}
              disabled={!isEditMode || !isAdmin}
              error={errors.joiningDate?.message}
              required
            />

            <Controller
              name="workLocation"
              control={control}
              render={({ field }) => (
                <FusionSelect
                  label="Deployment Node"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!isEditMode || !isAdmin}
                  options={["NaviMumbai", "Delhi", "Kochi", "Remote"]}
                  error={errors.workLocation?.message}
                  required
                />
              )}
            />

            <Controller
              name="employmentType"
              control={control}
              render={({ field }) => (
                <FusionSelect
                  label="Engagement Protocol"
                  value={field.value || ""}
                  onValueChange={field.onChange}
                  disabled={!isEditMode || !isAdmin}
                  options={["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]}
                  error={errors.employmentType?.message}
                  required
                />
              )}
            />
            
            <div className="p-6 rounded-[2rem] bg-muted/30 border border-border/50 flex items-center gap-4">
               <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Icon icon="ph:info-bold" className="text-xl" />
               </div>
               <p className="text-[0.6rem] font-bold text-muted-foreground/60 uppercase tracking-widest leading-relaxed">
                  Operational parameters can only be mutated by <span className="text-primary">Admin protocols</span>.
               </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
