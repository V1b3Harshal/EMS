// src/components/add-New-Employee/JobDetailsForm.tsx
"use client";

import React from "react";
import { useFormContext, Controller } from "react-hook-form";
import { OnboardingData } from "@/utils/onboarding-schema";

import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

export default function JobDetailsForm() {
  const { register, control, formState: { errors } } = useFormContext<OnboardingData>();

  return (
    <div className="space-y-10">
      <FusionSectionHeader
        icon="ph:briefcase-bold"
        title="Assignment Matrix"
        description="Operational role & structural positioning"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
        <Controller name="department" control={control} render={({ field }) => (
          <FusionSelect
            label="Functional Department"
            required
            value={field.value ?? ""}
            onValueChange={field.onChange}
            options={["Admin", "HR", "Software", "Hardware", "Production"]}
            error={errors.department?.message}
          />
        )} />

        <Controller name="position" control={control} render={({ field }) => (
          <FusionSelect
            label="Strategic Position"
            required
            value={field.value ?? ""}
            onValueChange={field.onChange}
            options={[
              "Software_Development_Engineer", "Embedded_Software_Development_Engineer", 
              "Hardware_Engineer", "Chief_Technology_Officer", 
              "Chief_Executive_Officer", "Project_Manager"
            ]}
            error={errors.position?.message}
          />
        )} />

        <Controller name="role" control={control} render={({ field }) => (
          <FusionSelect
            label="System Privilege Role"
            required
            value={field.value ?? ""}
            onValueChange={field.onChange}
            options={[
              { label: "ADMIN (Full Control)", value: "ADMIN" },
              { label: "HR (Personnel Access)", value: "HR" },
              { label: "EMPLOYEE (Standard Access)", value: "EMPLOYEE" }
            ]}
            error={errors.role?.message}
          />
        )} />

        <Controller name="workLocation" control={control} render={({ field }) => (
          <FusionSelect
            label="Physical Work Location"
            required
            value={field.value ?? ""}
            onValueChange={field.onChange}
            options={[
              { label: "Navi Mumbai HQ", value: "NaviMumbai" },
              { label: "Delhi Regional", value: "Delhi" },
              { label: "Kochi Branch", value: "Kochi" },
              { label: "Remote Operations", value: "Remote" }
            ]}
            error={errors.workLocation?.message}
          />
        )} />

        <Controller name="employmentType" control={control} render={({ field }) => (
          <FusionSelect
            label="Contractual Engagement"
            required
            value={field.value ?? ""}
            onValueChange={field.onChange}
            options={[
              { label: "Full Time Permanent", value: "FULL_TIME" },
              { label: "Part Time Engagement", value: "PART_TIME" },
              { label: "Project Contract", value: "CONTRACT" },
              { label: "Apprentice / Intern", value: "INTERN" }
            ]}
            error={errors.employmentType?.message}
          />
        )} />

        <FusionInput
          label="Activation Date (Joining)"
          required
          type="date"
          {...register("joiningDate")}
          error={errors.joiningDate?.message}
        />
      </div>
    </div>
  );
}
