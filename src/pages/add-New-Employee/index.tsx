// src/pages/add-New-Employee/index.tsx

import React, { useState, useEffect } from "react";
import Head from "next/head";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sileo } from "sileo";

import PersonalInfoForm from "@/components/add-New-Employee/PersonalInfoForm";
import JobDetailsForm from "@/components/add-New-Employee/JobDetailsForm";
import QualificationsForm from "@/components/add-New-Employee/QualificationsForm";
import DocumentsForm from "@/components/add-New-Employee/DocumentsForm";

import { onboardingSchema, OnboardingData, addressSchema } from "@/utils/onboarding-schema";
import { flattenToFormData } from "@/utils/fusion-file-utils";
import * as z from "zod";

export type Address = z.infer<typeof addressSchema>;
export type CreateUserFormData = OnboardingData;

const STEPS = [
  { id: "personal", label: "Personal Information", icon: "ph:user-circle-bold", desc: "Profile" },
  { id: "job", label: "Job Details", icon: "ph:briefcase-bold", desc: "Role" },
  { id: "qualifications", label: "Education", icon: "ph:student-bold", desc: "Background" },
  { id: "documents", label: "Documents", icon: "ph:folders-bold", desc: "Uploads" },
];

export default function CreateUserPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [activeStep, setActiveStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const methods = useForm<OnboardingData>({
    resolver: zodResolver(onboardingSchema),
    mode: "onChange",
    defaultValues: {
      firstName: "", lastName: "", email: "", phoneNumber: "", dob: "",
      residentialAddress: { flat: "", street: "", landmark: "", city: "", district: "", state: "", pin: "" },
      permanentAddress: { flat: "", street: "", landmark: "", city: "", district: "", state: "", pin: "" },
      sameAsResidential: false,
      emergencyContacts: [],
      qualifications: [],
      experiences: [],
      department: "",
      position: "",
      role: "EMPLOYEE",
      workLocation: "",
      employmentType: "",
      joiningDate: new Date().toISOString().split('T')[0],
      documents: {},
    }
  });

  const { handleSubmit, trigger, reset, setValue, formState: { errors } } = methods;

  useEffect(() => {
    if (status !== "loading" && (!session || (session.user.role !== "ADMIN" && session.user.role !== "HR"))) {
      router.push("/unauthorized");
    }
  }, [session, status, router]);

  const fillSampleData = () => {
    reset({
      firstName: "Synthetic",
      lastName: "Proton",
      email: "synthetic.proton@ems.sys",
      phoneNumber: "9876543210",
      dob: "1995-05-05",
      gender: "M",
      bloodGroup: "O_POSITIVE",
      nationality: "Indian",
      residentialAddress: { flat: "Node 42", street: "Matrix Blvd", city: "Navi Mumbai", state: "Maharashtra", pin: "400706" },
      permanentAddress: { flat: "Node 42", street: "Matrix Blvd", city: "Navi Mumbai", state: "Maharashtra", pin: "400706" },
      sameAsResidential: true,
      emergencyContacts: [{ name: "Backup Node", relationship: "Redundancy", phoneNumber: "1234567890", email: "backup@ems.sys" }],
      department: "Software",
      position: "Software_Development_Engineer",
      role: "EMPLOYEE",
      workLocation: "NaviMumbai",
      employmentType: "FULL_TIME",
      joiningDate: new Date().toISOString().split('T')[0],
      qualifications: [{ name: "B.Tech Computer Science", level: "Graduate", institution: "Tech University", startDate: "2015-06-01", endDate: "2019-06-01" }],
      experiences: [{ company: "Old Guard Tech", jobTitle: "Junior Dev", startDate: "2019-07-01", endDate: "2021-07-01", description: "Legacy system maintenance." }],
      documents: {},
    });
    sileo.success({ title: "Form Filled", description: "Sample data has been added for testing purposes." });
  };

  const handleNext = async () => {
    const stepId = STEPS[activeStep].id;
    let fieldsToValidate: any[] = [];
    
    if (stepId === "personal") fieldsToValidate = ["firstName", "lastName", "email", "phoneNumber", "dob", "gender", "bloodGroup", "nationality", "residentialAddress", "emergencyContacts"];
    if (stepId === "job") fieldsToValidate = ["department", "position", "role", "workLocation", "employmentType", "joiningDate"];
    if (stepId === "qualifications") fieldsToValidate = ["qualifications", "experiences"];

    const isStepValid = await trigger(fieldsToValidate as any);
    
    if (isStepValid) {
      if (activeStep < STEPS.length - 1) setActiveStep(prev => prev + 1);
      else handleSubmit(finalizeSubmission)();
    } else {
      sileo.error({ title: "Form Incomplete", description: "Please review the form for missing or invalid details." });
    }
  };

  const finalizeSubmission = async (data: OnboardingData) => {
    setIsSubmitting(true);
    
    // Construct FormData matrix
    const formData = flattenToFormData(data);
    
    // Inject Profile Image artifact if present
    const profileInput = document.getElementById("profileImageInput") as HTMLInputElement;
    if (profileInput?.files?.[0]) {
      formData.append("profileImage", profileInput.files[0]);
    }

    try {
      const response = await fetch("/api/users/newUser", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to add employee");
      }

      const result = await response.json();
      sileo.success({ title: "Employee Added", description: `Employee ${data.firstName} has been successfully registered.` });
      router.push("/manage/users");
    } catch (err: any) {
      sileo.error({ title: "System Error", description: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "loading") return null;

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden font-sans">
      <Head>
        <title>EMS | Add New Employee</title>
      </Head>

      <div className="absolute inset-0 z-0 opacity-30">
        <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-[1700px] mx-auto px-6 lg:px-10 py-10 space-y-12">
        {/* Header Protocol */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 md:gap-10">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-3 mb-4">
               <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/30">
                  <Icon icon="ph:user-plus-bold" className="text-xl" />
               </div>
               <span className="text-[9px] font-black uppercase tracking-[0.4em] text-primary">Employee Onboarding</span>
            </div>
            <h1 className="text-3xl md:text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9] text-foreground">
              Add New <span className="text-muted-foreground/30">Employee</span>
            </h1>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 md:gap-3 bg-card border border-border p-2 md:p-3 rounded-2xl md:rounded-[2rem] shadow-sm w-fit">
             <Button onClick={fillSampleData} variant="ghost" className="h-10 md:h-12 px-4 md:px-6 rounded-xl bg-muted hover:bg-card text-[0.6rem] font-black uppercase tracking-widest flex items-center gap-2 border border-border transition-all shadow-sm">
                <Icon icon="ph:magic-wand-bold" className="text-base md:text-lg text-amber-500" />
                <span className="hidden sm:inline">Fill Sample</span>
                <span className="sm:hidden">Fill</span>
             </Button>
             <div className="h-8 w-px bg-border mx-1" />
             <Button 
               onClick={handleNext}
               disabled={isSubmitting}
               className="h-10 md:h-12 px-6 md:px-8 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.6rem] transition-all flex items-center gap-2 shadow-md"
             >
                {isSubmitting ? <Icon icon="ph:spinner-gap-bold" className="text-lg animate-spin" /> : <Icon icon={activeStep === STEPS.length - 1 ? "ph:check-circle-bold" : "ph:arrow-right-bold"} className="text-lg" />}
                <span>{activeStep === STEPS.length - 1 ? "Submit" : "Next"}</span>
             </Button>
          </motion.div>
        </div>

        {/* Fusion Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Navigation Matrix */}
          <div className="xl:col-span-2 flex xl:flex-col gap-2 md:gap-3 sticky top-0 md:top-10 z-20 bg-background/80 backdrop-blur-md py-4 md:py-0 overflow-x-auto no-scrollbar">
            {STEPS.map((step, idx) => (
              <button 
                key={step.id} 
                disabled={idx > activeStep && !isSubmitting}
                onClick={() => idx < activeStep && setActiveStep(idx)}
                className={cn(
                  "min-w-[140px] xl:min-w-0 flex-1 group relative p-3 md:p-5 rounded-2xl md:rounded-[1.75rem] border transition-all duration-500 flex items-center gap-3 md:gap-4 overflow-hidden",
                  activeStep === idx 
                    ? "bg-primary text-primary-foreground border-primary shadow-lg scale-[1.02]" 
                    : idx < activeStep ? "bg-accent/10 border-accent/20 text-accent hover:bg-accent/20" : "bg-muted border-border text-muted-foreground/30 opacity-40 cursor-not-allowed"
                )}
              >
                <div className={cn(
                  "h-9 w-9 md:h-11 md:w-11 rounded-xl flex items-center justify-center text-lg shrink-0 transition-transform duration-500 group-hover:scale-110",
                  activeStep === idx ? "bg-white/10" : "bg-primary/10"
                )}>
                  <Icon icon={idx < activeStep ? "ph:check-bold" : step.icon} />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-widest leading-none mb-1 truncate">{step.label}</p>
                  <p className={cn("text-[0.5rem] md:text-[0.55rem] font-bold uppercase tracking-widest truncate", activeStep === idx ? "text-primary-foreground" : "text-muted-foreground")}>{step.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Content Matrix */}
          <div className="xl:col-span-10">
            <Card className="rounded-[2.5rem] border-border bg-card shadow-sm overflow-hidden min-h-[800px] relative">
              <CardContent className="p-0">
                <FormProvider {...methods}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeStep}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.3 }}
                      className="p-6 md:p-10 lg:p-14"
                    >
                      {activeStep === 0 && <PersonalInfoForm />}
                      {activeStep === 1 && <JobDetailsForm />}
                      {activeStep === 2 && <QualificationsForm />}
                      {activeStep === 3 && <DocumentsForm />}
                    </motion.div>
                  </AnimatePresence>
                </FormProvider>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
