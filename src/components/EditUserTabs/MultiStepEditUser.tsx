// src/components/EditUserTabs/MultiStepEditUser.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import { sileo } from "sileo";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Child forms
import PersonalInfoForm from "./GeneralInfo";
import JobDetailsForm from "./JobDetails";
import QualificationsForm from "./Qualifications";
import DocumentsSection from "./Documents";
import PayslipSection from "./PayslipSection";
import { MasterHistoryView, ChangeHistoryEntry } from "@/components/forms/fusion/FusionHistorySection";

// Hooks
import { useUserData } from "../../hooks/useUserData";
import { useAuditLogs } from "../../hooks/useAuditLogs";

// Helpers
import { processAuditLogs } from "@/lib/processAuditLogs";
import { cn } from "@/lib/utils";
import { onboardingSchema, OnboardingData } from "@/utils/onboarding-schema";

// shadcn/ui components
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";

const STEPS = [
  { id: "personalInfo", label: "Personnel", icon: "ph:user-circle-bold", desc: "Identity" },
  { id: "jobDetails", label: "Assignment", icon: "ph:briefcase-bold", desc: "Protocols" },
  { id: "qualifications", label: "Credentials", icon: "ph:student-bold", desc: "Registries" },
  { id: "documents", label: "Archives", icon: "ph:folders-bold", desc: "Asset Vault" },
  { id: "payslips", label: "Compensation", icon: "ph:money-bold", desc: "Payroll" },
  { id: "history", label: "Audit Log", icon: "ph:clock-counter-clockwise-bold", desc: "History" },
];

type TabID = "general" | "assignment" | "credentials" | "documents" | "history";

const MultiStepEditUser: React.FC = () => {
  const router = useRouter();
  const { username } = router.query;
  const { data: session } = useSession();

  const {
    userData,
    error: userError,
    fetchUser,
    updateUser,
    deleteUser,
    status
  } = useUserData();
  
  const { auditLogs, totalLogs, isLoading: isLogsLoading, fetchAuditLogs } = useAuditLogs();

  const [activeTab, setActiveTab] = useState<string>("personalInfo");
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [deleteConfirm, setDeleteConfirm] = useState<boolean>(false);
  const [saveConfirm, setSaveConfirm] = useState<boolean>(false);
  
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [historyPage, setHistoryPage] = useState(1);
  const HISTORY_LIMIT = 10;

  const methods = useForm<OnboardingData>({
    resolver: zodResolver(onboardingSchema),
    mode: "onChange",
  });

  const { reset, handleSubmit, formState: { isDirty } } = methods;

  useEffect(() => {
    if (typeof username === "string") {
      fetchUser(username);
    }
  }, [username, fetchUser]);

  useEffect(() => {
    if (typeof username === "string" && activeTab === "history") {
      fetchAuditLogs(username, historyPage, HISTORY_LIMIT);
    }
  }, [username, activeTab, historyPage, fetchAuditLogs]);

  const changeHistory = useMemo(() => processAuditLogs(auditLogs), [auditLogs]);

  const flattenedHistory = useMemo(() => {
    const flattened: ChangeHistoryEntry[] = [];
    Object.entries(changeHistory).forEach(([field, entries]) => {
      entries.forEach(entry => {
        flattened.push({ ...entry, field });
      });
    });
    return flattened.sort((a, b) => new Date(b.datePerformed).getTime() - new Date(a.datePerformed).getTime());
  }, [changeHistory]);

  const toggleEditMode = useCallback(async () => {
    if (isEditMode) {
      if (userData) {
        const formatDate = (dateStr: string | null | undefined) => {
          if (!dateStr) return dateStr;
          try { return new Date(dateStr).toISOString().split('T')[0]; } catch (e) { return dateStr; }
        };
        const formData = {
          ...userData,
          profileImageUrl: userData.avatarImageUrl || userData.profileImageUrl,
          dob: formatDate(userData.dob as any),
          joiningDate: formatDate(userData.joiningDate as any),
          residentialAddress: userData.residentialAddress || { flat: "", street: "", city: "", state: "", pin: "", landmark: "", district: "" },
          permanentAddress: userData.permanentAddress || { flat: "", street: "", city: "", state: "", pin: "", landmark: "", district: "" },
          emergencyContacts: userData.emergencyContacts?.length ? userData.emergencyContacts : [{ name: "", relationship: "", phoneNumber: "", email: "" }],
          qualifications: userData.qualifications?.map((q: any) => ({ ...q, startDate: formatDate(q.startDate), endDate: formatDate(q.endDate) })),
          experiences: userData.experiences?.map((e: any) => ({ ...e, startDate: formatDate(e.startDate), endDate: formatDate(e.endDate) })),
          certifications: userData.certifications?.map((c: any) => ({ ...c, issueDate: formatDate(c.issueDate), expiryDate: formatDate(c.expiryDate) }))
        };
        reset(formData as any);
      }
      setIsEditMode(false);
    } else {
      setIsEditMode(true);
      setTimeout(() => methods.trigger(), 100);
    }
  }, [isEditMode, reset, userData, methods]);

  useEffect(() => {
    if (userData) {
      const formatDate = (dateStr: string | null | undefined) => {
        if (!dateStr) return dateStr;
        try { return new Date(dateStr).toISOString().split('T')[0]; } catch (e) { return dateStr; }
      };
      const formData = {
        ...userData,
        profileImageUrl: userData.avatarImageUrl || userData.profileImageUrl,
        dob: formatDate(userData.dob as any),
        joiningDate: formatDate(userData.joiningDate as any),
        residentialAddress: userData.residentialAddress || { flat: "", street: "", city: "", state: "", pin: "", landmark: "", district: "" },
        permanentAddress: userData.permanentAddress || { flat: "", street: "", city: "", state: "", pin: "", landmark: "", district: "" },
        emergencyContacts: userData.emergencyContacts?.length ? userData.emergencyContacts : [{ name: "", relationship: "", phoneNumber: "", email: "" }],
        qualifications: userData.qualifications?.map((q: any) => ({ ...q, startDate: formatDate(q.startDate), endDate: formatDate(q.endDate) })),
        experiences: userData.experiences?.map((e: any) => ({ ...e, startDate: formatDate(e.startDate), endDate: formatDate(e.endDate) })),
        certifications: userData.certifications?.map((c: any) => ({ ...c, issueDate: formatDate(c.issueDate), expiryDate: formatDate(c.expiryDate) }))
      };
      reset(formData as any);
      if (isEditMode) methods.trigger();
    }
  }, [userData, reset, isEditMode, methods]);

  const { formState: { errors } } = methods;

  const onInvalid = useCallback((errs: any) => {
    const errorSections: string[] = [];
    const tabsToSwitch: string[] = [];

    if (errs.firstName || errs.lastName || errs.email || errs.dob || errs.gender || errs.bloodGroup || errs.residentialAddress || errs.permanentAddress) {
      errorSections.push("Personnel");
      tabsToSwitch.push("personalInfo");
    }
    if (errs.department || errs.position || errs.employmentType || errs.workLocation || errs.joiningDate) {
      errorSections.push("Assignment");
      tabsToSwitch.push("jobDetails");
    }
    if (errs.qualifications || errs.experiences || errs.certifications) {
      errorSections.push("Credentials");
      tabsToSwitch.push("qualifications");
    }

    sileo.error({
      title: "Registry Validation Aborted",
      description: `Discrepancies detected in: ${errorSections.length > 0 ? errorSections.join(", ") : "Mandatory Fields"}.`
    });

    if (tabsToSwitch.length > 0) setActiveTab(tabsToSwitch[0]);
    setSaveConfirm(false);
  }, []);

  const onUpdateUser = useCallback(async (data: OnboardingData) => {
    if (!username) return;
    setIsSyncing(true);
    const execution = (async () => {
      let finalData = { ...data, username: username as string };
      const response = await fetch(`/api/users/updateUser`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalData),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Update failure");
      }
      await fetchUser(username as string);
      setIsEditMode(false);
      setSaveConfirm(false);
      return { 
        title: "Registry Synchronized", 
        description: `Personnel artifacts for ${data.firstName} have been committed to the central registry.` 
      };
    })();

    sileo.promise(execution, {
      loading: { title: "Synchronizing Registry", description: "Executing secure commit to the central database..." },
      success: (res: any) => ({ title: res.title, description: res.description }),
      error: (err: any) => ({ title: "Protocol Error", description: `Synchronization failed: ${err.message}` }),
    });

    execution.finally(() => setIsSyncing(false));
  }, [username, fetchUser]);

  const onDeleteUser = useCallback(async () => {
    if (!userData?.username) return;
    const execution = (async () => {
      await deleteUser(userData.username!);
      setDeleteConfirm(false);
      router.push("/manage/users");
      return { title: "Identity Purged", description: "Personnel record permanently removed." };
    })();
    sileo.promise(execution, {
      loading: { title: "Purging Identity", description: "Executing permanent de-synchronization..." },
      success: (res: any) => ({ title: res.title, description: res.description }),
      error: (err: any) => ({ title: "Purge Failure", description: err.message }),
    });
  }, [userData, deleteUser, router]);

  if (userError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-12">
        <div className="max-w-md w-full bg-destructive/5 border border-destructive/10 rounded-[2.5rem] p-12 text-center space-y-8">
           <Icon icon="ph:warning-duotone" className="text-8xl text-destructive mx-auto" />
           <h2 className="text-3xl font-black">Registry Failure</h2>
           <p className="text-muted-foreground font-medium">{userError}</p>
           <Button onClick={() => router.push("/manage/users")} className="w-full h-16 rounded-2xl bg-destructive text-destructive-foreground font-black uppercase tracking-widest text-xs">Return to Central</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden font-sans">
      <Head>
        <title>EMS | Registry Operations</title>
      </Head>

      {/* Atmospheric Artifacts */}
      <div className="absolute inset-0 z-0 opacity-30">
        <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full" />
      </div>

      <AnimatePresence>
        {status.isDeleting && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-xl flex flex-col items-center justify-center gap-6">
             <Icon icon="ph:spinner-gap-bold" className="text-7xl text-destructive animate-spin" />
             <div className="text-center space-y-2">
                <h2 className="text-2xl font-black uppercase tracking-tighter">Purging Personnel ID</h2>
                <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-[0.3em]">Registry De-synchronization in Progress</p>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 max-w-[1700px] mx-auto px-6 lg:px-10 py-10 space-y-12">
        {/* Header Matrix */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-10">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-3 mb-4">
               <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/30">
                  <Icon icon="ph:user-circle-gear-bold" className="text-xl" />
               </div>
               <span className="text-[9px] font-black uppercase tracking-[0.4em] text-primary">Personnel Registry Operations</span>
            </div>
            <h1 className="text-5xl xl:text-7xl font-black tracking-tighter leading-none text-foreground">
              {userData?.firstName} <span className="text-muted-foreground/30">{userData?.lastName}</span>
            </h1>
            <div className="flex items-center gap-5 mt-6 text-muted-foreground/60 font-black uppercase tracking-widest text-[0.55rem]">
               <div className="flex items-center gap-2">
                  <Icon icon="ph:fingerprint-bold" className="text-primary" />
                  <span>ID: {userData?.username}</span>
               </div>
               <div className="flex items-center gap-2">
                  <Icon icon="ph:shield-check-bold" className="text-accent" />
                  <span>Role: {userData?.role}</span>
               </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 bg-card border border-border p-3 rounded-[2rem] shadow-sm">
             <Button 
               onClick={isEditMode ? () => setSaveConfirm(true) : toggleEditMode}
               disabled={isEditMode && !isDirty}
               className={cn(
                 "h-12 px-8 rounded-xl font-black uppercase tracking-widest text-[0.6rem] transition-all duration-500 flex items-center gap-2 shadow-md",
                 isEditMode ? "bg-accent hover:bg-accent/90 text-accent-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90"
               )}
             >
                <Icon icon={isEditMode ? "ph:cloud-arrow-up-bold" : "ph:pencil-simple-bold"} className="text-lg" />
                {isEditMode ? "Commit Registry" : "Modify Protocol"}
             </Button>
             {isEditMode && (
               <Button onClick={toggleEditMode} variant="ghost" className="h-12 px-6 rounded-xl text-muted-foreground hover:text-foreground font-black uppercase tracking-widest text-[0.6rem] border border-border">Abort</Button>
             )}
             {(session?.user?.role === "ADMIN" || session?.user?.role === "HR") && !isEditMode && (
               <>
                 <div className="h-8 w-px bg-border mx-1" />
                 <Button 
                    onClick={() => setDeleteConfirm(true)} 
                    variant="ghost" 
                    className="h-12 px-6 rounded-xl text-destructive hover:bg-destructive/5 font-black uppercase tracking-widest text-[0.6rem] border border-transparent hover:border-destructive/20"
                 >
                    <Icon icon="ph:trash-bold" className="text-lg" />
                 </Button>
               </>
             )}
          </motion.div>
        </div>

        {/* Fusion Registry Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Navigation Matrix */}
          <div className="xl:col-span-2 space-y-3 sticky top-10">
            {STEPS.map((step) => (
              <button 
                key={step.id} 
                onClick={() => {
                  setActiveTab(step.id);
                  if (step.id === "history") setHistoryPage(1);
                }} 
                className={cn(
                  "w-full group relative p-5 rounded-[1.75rem] border transition-all duration-500 flex items-center gap-4 overflow-hidden",
                  activeTab === step.id 
                    ? "bg-primary text-primary-foreground border-primary shadow-lg scale-[1.02]" 
                    : "bg-card border-border text-muted-foreground hover:bg-muted/50 hover:border-border/80"
                )}
              >
                <div className={cn(
                  "h-11 w-11 rounded-xl flex items-center justify-center text-xl shrink-0 transition-transform duration-500 group-hover:scale-110",
                  activeTab === step.id ? "bg-white/10" : "bg-primary/10"
                )}>
                  <Icon icon={step.icon} />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-[0.65rem] font-black uppercase tracking-widest leading-none mb-1 truncate">{step.label}</p>
                  <p className={cn("text-[0.55rem] font-bold uppercase tracking-widest truncate", activeTab === step.id ? "text-primary-foreground" : "text-muted-foreground")}>{step.desc}</p>
                </div>
                {activeTab === step.id && (
                  <motion.div layoutId="nav-pill" className="absolute left-0 w-1 h-6 bg-primary-foreground rounded-r-full" />
                )}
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
                      key={activeTab}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.3 }}
                      className="p-10 lg:p-14"
                    >
                      {activeTab === "personalInfo" && (
                        <PersonalInfoForm userUsername={userData?.username || ""} isEditMode={isEditMode} />
                      )}
                      {activeTab === "jobDetails" && (
                        <JobDetailsForm currentUserRole={session?.user?.role || ""} isEditMode={isEditMode} />
                      )}
                      {activeTab === "qualifications" && (
                        <QualificationsForm isEditMode={isEditMode} />
                      )}
                      {activeTab === "documents" && (
                        <DocumentsSection userUsername={userData?.username || ""} isEditMode={isEditMode} />
                      )}
                      {activeTab === "payslips" && (
                        <PayslipSection userUsername={userData?.username || ""} currentUserRole={session?.user?.role || ""} />
                      )}
                      {activeTab === "history" && (
                        <MasterHistoryView 
                          history={flattenedHistory} 
                          totalCount={totalLogs}
                          currentPage={historyPage}
                          limit={HISTORY_LIMIT}
                          onPageChange={setHistoryPage}
                          isLoading={isLogsLoading}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </FormProvider>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Confirmation Protocols */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent className="rounded-[2.5rem] border-border bg-card shadow-2xl p-10 max-w-lg">
          <DialogHeader className="space-y-4">
             <div className="h-16 w-16 rounded-[1.5rem] bg-destructive/10 flex items-center justify-center text-destructive border border-destructive/20 mb-2">
                <Icon icon="ph:warning-circle-bold" className="text-3xl" />
             </div>
             <DialogTitle className="text-3xl font-black tracking-tighter">Purge Personnel ID?</DialogTitle>
             <DialogDescription className="text-muted-foreground font-bold text-sm leading-relaxed uppercase tracking-wider">
               Permanent de-synchronization of <span className="text-foreground font-black">{userData?.firstName} {userData?.lastName}</span>.
             </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-4 mt-10">
             <Button disabled={status.isDeleting} onClick={() => setDeleteConfirm(false)} variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[0.6rem] border border-border">Abort</Button>
             <Button 
               disabled={status.isDeleting} 
               onClick={onDeleteUser} 
               className="flex-1 h-14 rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90 font-black uppercase tracking-widest text-[0.6rem] shadow-lg flex items-center justify-center gap-2"
             >
                {status.isDeleting ? <Icon icon="ph:spinner-gap-bold" className="text-lg animate-spin" /> : "Confirm Purge"}
             </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={saveConfirm} onOpenChange={setSaveConfirm}>
        <DialogContent className="rounded-[2.5rem] border-border bg-card shadow-2xl p-10 max-w-lg">
          <DialogHeader className="space-y-4">
             <div className="h-16 w-16 rounded-[1.5rem] bg-accent/10 flex items-center justify-center text-accent border border-accent/20 mb-2">
                <Icon icon="ph:cloud-check-bold" className="text-3xl" />
             </div>
             <DialogTitle className="text-3xl font-black tracking-tighter">Synchronize Registry?</DialogTitle>
             <DialogDescription className="text-muted-foreground font-bold text-sm leading-relaxed uppercase tracking-wider">
               Commit modified artifacts to the personnel dossier.
             </DialogDescription>
          </DialogHeader>
           <div className="flex items-center gap-4 mt-10">
             <Button disabled={isSyncing} onClick={() => setSaveConfirm(false)} variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[0.6rem] border border-border">Abort</Button>
             <Button 
               disabled={isSyncing} 
               onClick={handleSubmit(onUpdateUser, onInvalid)} 
               className="flex-1 h-14 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.6rem] shadow-lg flex items-center justify-center gap-2"
             >
                {isSyncing ? <Icon icon="ph:spinner-gap-bold" className="text-lg animate-spin" /> : "Synchronize"}
             </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MultiStepEditUser;
