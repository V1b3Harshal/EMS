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
import * as XLSX from 'xlsx';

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
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";

const STEPS = [
  { id: "personalInfo", label: "Personal", icon: "ph:user-circle-bold", desc: "Identity" },
  { id: "jobDetails", label: "Job Details", icon: "ph:briefcase-bold", desc: "Employment" },
  { id: "qualifications", label: "Education", icon: "ph:student-bold", desc: "Credentials" },
  { id: "documents", label: "Documents", icon: "ph:folders-bold", desc: "Files" },
  { id: "payslips", label: "Payslips", icon: "ph:money-bold", desc: "Payroll" },
  { id: "history", label: "Activity", icon: "ph:clock-counter-clockwise-bold", desc: "History" },
];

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

  // Better Export System Logic
  const logExportAction = async (format: string) => {
    if (!userData) return;
    try {
      await fetch('/api/users/logExport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUsername: userData.username,
          details: {
             action: `Personnel Portfolio Exported (${format})`,
             format: format,
             scope: "Full Data Extract",
             timestamp: new Date().toISOString()
          }
        })
      });
    } catch (e) {
      console.error("Audit log failed", e);
    }
  };

  const handleExportPDF = () => {
    if (!userData) return;
    const execution = (async () => {
      await logExportAction("PDF/Print");
      window.print();
      return { title: "Dossier Prepared", description: "Standardized personnel profile ready for print/PDF." };
    })();

    sileo.promise(execution, {
      loading: { title: "Rendering Dossier", description: "Applying enterprise branding..." },
      success: (res: any) => ({ title: res.title, description: res.description }),
      error: { title: "Print Failure", description: "Failed to initialize print engine." }
    });
  };

  const handleExportExcel = () => {
    if (!userData) return;
    const execution = (async () => {
      await logExportAction("Excel");
      
      const flattenData = {
        "Employee ID": userData.username,
        "Full Name": `${userData.firstName} ${userData.middleName || ''} ${userData.lastName}`,
        "Email": userData.email,
        "Phone": userData.phoneNumber,
        "DOB": userData.dob ? new Date(userData.dob).toLocaleDateString() : 'N/A',
        "Gender": userData.gender,
        "Blood Group": userData.bloodGroup,
        "Department": userData.department,
        "Position": userData.position,
        "Work Location": userData.workLocation,
        "Employment Type": userData.employmentType,
        "Joining Date": userData.joiningDate ? new Date(userData.joiningDate).toLocaleDateString() : 'N/A',
        "Role": userData.role,
        "Residential Address": `${userData.residentialAddress?.flat || ''} ${userData.residentialAddress?.street || ''}, ${userData.residentialAddress?.city || ''}`,
        "Permanent Address": `${userData.permanentAddress?.flat || ''} ${userData.permanentAddress?.street || ''}, ${userData.permanentAddress?.city || ''}`,
        "Qualifications Count": userData.qualifications?.length || 0,
        "Experience Years": userData.experiences?.length || 0,
      };

      const worksheet = XLSX.utils.json_to_sheet([flattenData]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Employee Profile");
      XLSX.writeFile(workbook, `Personnel_Extract_${userData.username}.xlsx`);

      return { title: "Data Exported", description: "Full personnel dataset saved to Excel." };
    })();

    sileo.promise(execution, {
      loading: { title: "Compiling Data", description: "Generating spreadsheet matrix..." },
      success: (res: any) => ({ title: res.title, description: res.description }),
      error: { title: "Export Failure", description: "Failed to generate Excel file." }
    });
  };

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
               <span className="text-[9px] font-black uppercase tracking-[0.4em] text-primary">Employee Profile Management</span>
            </div>
            <h1 className="text-3xl md:text-5xl lg:text-7xl font-black tracking-tighter leading-[0.9] text-foreground">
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

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 md:gap-3 bg-card border border-border p-2 md:p-3 rounded-2xl md:rounded-[2rem] shadow-sm w-fit">
             {!isEditMode && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      className="h-10 md:h-12 px-4 rounded-xl text-muted-foreground hover:text-primary font-black uppercase tracking-widest text-[0.6rem] border border-transparent hover:border-primary/20 flex items-center gap-2"
                    >
                       <Icon icon="ph:file-arrow-down-bold" className="text-xl" />
                       <span className="hidden md:inline">Export Portfolio</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="rounded-2xl p-2 border-border shadow-2xl min-w-56">
                    <DropdownMenuLabel className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/50 px-3 py-2">Select Format</DropdownMenuLabel>
                    <DropdownMenuItem onClick={handleExportPDF} className="rounded-xl p-3 flex items-center gap-3 cursor-pointer group hover:bg-primary/5 transition-colors">
                       <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                          <Icon icon="ph:file-pdf-bold" className="text-xl" />
                       </div>
                       <div>
                          <p className="text-xs font-bold">PDF Dossier</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-black">Branded Print Format</p>
                       </div>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1 opacity-50" />
                    <DropdownMenuItem onClick={handleExportExcel} className="rounded-xl p-3 flex items-center gap-3 cursor-pointer group hover:bg-emerald-500/5 transition-colors">
                       <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                          <Icon icon="ph:file-xls-bold" className="text-xl" />
                       </div>
                       <div>
                          <p className="text-xs font-bold">Excel Dataset</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-black">Raw Data Matrix</p>
                       </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
             )}
             <Button 
               onClick={isEditMode ? () => setSaveConfirm(true) : toggleEditMode}
               disabled={isEditMode && !isDirty}
               className={cn(
                 "h-10 md:h-12 px-6 md:px-8 rounded-xl font-black uppercase tracking-widest text-[0.6rem] transition-all duration-500 flex items-center gap-2 shadow-md",
                 isEditMode ? "bg-accent hover:bg-accent/90 text-accent-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90"
               )}
             >
                <Icon icon={isEditMode ? "ph:cloud-arrow-up-bold" : "ph:pencil-simple-bold"} className="text-lg" />
                <span>{isEditMode ? "Save Changes" : "Edit Profile"}</span>
             </Button>
             {isEditMode && (
                <Button onClick={toggleEditMode} variant="ghost" className="h-10 md:h-12 px-4 md:px-6 rounded-xl text-muted-foreground hover:text-foreground font-black uppercase tracking-widest text-[0.6rem] border border-border">Cancel</Button>
             )}
             {(session?.user?.role === "ADMIN" || session?.user?.role === "HR") && !isEditMode && (
               <>
                 <div className="h-8 w-px bg-border mx-1" />
                 <Button 
                    onClick={() => setDeleteConfirm(true)} 
                    variant="ghost" 
                    className="h-10 md:h-12 px-4 rounded-xl text-destructive hover:bg-destructive/5 font-black uppercase tracking-widest text-[0.6rem] border border-transparent hover:border-destructive/20"
                 >
                    <Icon icon="ph:trash-bold" className="text-lg" />
                 </Button>
               </>
             )}
          </motion.div>
        </div>

        {/* Hidden Print Template */}
        <div id="print-dossier" className="hidden print:block fixed inset-0 bg-white z-[9999] p-10 overflow-auto">
           <div className="max-w-4xl mx-auto space-y-10">
              <div className="flex justify-between items-start border-b-4 border-black pb-8">
                 <div className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase">Personnel Dossier</h1>
                    <p className="text-sm font-bold text-muted-foreground tracking-widest uppercase italic">HPrime Enterprise Management System</p>
                    <p className="text-xs font-mono">Reference: {userData?.username} / AUDIT_{Date.now()}</p>
                 </div>
                 {userData?.profileImageUrl && (
                   <img src={userData.profileImageUrl} alt="" className="h-32 w-32 rounded-2xl border-2 border-black object-cover" />
                 )}
              </div>

              <div className="grid grid-cols-2 gap-10">
                 <div className="space-y-6">
                    <div>
                       <h2 className="text-xs font-black uppercase tracking-widest border-b border-black mb-4">Identity Matrix</h2>
                       <div className="space-y-2 text-sm">
                          <p><b>Name:</b> {userData?.firstName} {userData?.middleName} {userData?.lastName}</p>
                          <p><b>Email:</b> {userData?.email}</p>
                          <p><b>Phone:</b> {userData?.phoneNumber}</p>
                          <p><b>Gender:</b> {userData?.gender}</p>
                          <p><b>DOB:</b> {userData?.dob ? new Date(userData.dob).toLocaleDateString() : 'N/A'}</p>
                       </div>
                    </div>
                    <div>
                       <h2 className="text-xs font-black uppercase tracking-widest border-b border-black mb-4">Residential Artefacts</h2>
                       <div className="space-y-2 text-sm">
                          <p><b>Address:</b> {userData?.residentialAddress?.flat}, {userData?.residentialAddress?.street}</p>
                          <p><b>Location:</b> {userData?.residentialAddress?.city}, {userData?.residentialAddress?.state} - {userData?.residentialAddress?.pin}</p>
                       </div>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div>
                       <h2 className="text-xs font-black uppercase tracking-widest border-b border-black mb-4">Organizational Assignment</h2>
                       <div className="space-y-2 text-sm">
                          <p><b>Department:</b> {userData?.department}</p>
                          <p><b>Position:</b> {userData?.position}</p>
                          <p><b>Location:</b> {userData?.workLocation}</p>
                          <p><b>Employment:</b> {userData?.employmentType}</p>
                          <p><b>Joining:</b> {userData?.joiningDate ? new Date(userData.joiningDate).toLocaleDateString() : 'N/A'}</p>
                       </div>
                    </div>
                 </div>
              </div>

              {userData?.qualifications && userData.qualifications.length > 0 && (
                 <div className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-widest border-b border-black mb-4">Academic Credentials</h2>
                    <table className="w-full text-xs text-left border-collapse">
                       <thead>
                          <tr className="bg-black text-white">
                             <th className="p-2">Institution</th>
                             <th className="p-2">Degree</th>
                             <th className="p-2">Period</th>
                          </tr>
                       </thead>
                       <tbody>
                          {userData.qualifications.map((q: any, i: number) => (
                             <tr key={i} className="border-b border-black">
                                <td className="p-2">{q.institution}</td>
                                <td className="p-2">{q.name} ({q.level})</td>
                                <td className="p-2">{q.startDate} - {q.endDate}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              )}

              <div className="pt-20 flex justify-between items-end border-t border-black italic text-[10px]">
                 <div className="space-y-4">
                    <div className="w-48 h-px bg-black" />
                    <p>HR Administrator Signature</p>
                 </div>
                 <p>Generated on {new Date().toLocaleString()}</p>
              </div>
           </div>
        </div>

        {/* Fusion Registry Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Navigation Matrix */}
          <div className="xl:col-span-2 flex xl:flex-col gap-2 md:gap-3 sticky top-0 md:top-10 z-20 bg-background/80 backdrop-blur-md py-4 md:py-0 overflow-x-auto no-scrollbar">
            {STEPS.map((step) => (
              <button 
                key={step.id} 
                onClick={() => {
                  setActiveTab(step.id);
                  if (step.id === "history") setHistoryPage(1);
                }} 
                className={cn(
                  "min-w-[140px] xl:min-w-0 flex-1 group relative p-3 md:p-5 rounded-2xl md:rounded-[1.75rem] border transition-all duration-500 flex items-center gap-3 md:gap-4 overflow-hidden",
                  activeTab === step.id 
                    ? "bg-primary text-primary-foreground border-primary shadow-lg scale-[1.02]" 
                    : "bg-card border-border text-muted-foreground hover:bg-muted/50 hover:border-border/80"
                )}
              >
                <div className={cn(
                  "h-9 w-9 md:h-11 md:w-11 rounded-xl flex items-center justify-center text-lg shrink-0 transition-transform duration-500 group-hover:scale-110",
                  activeTab === step.id ? "bg-white/10" : "bg-primary/10"
                )}>
                  <Icon icon={step.icon} />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-[0.6rem] md:text-[0.65rem] font-black uppercase tracking-widest leading-none mb-1 truncate">{step.label}</p>
                  <p className={cn("text-[0.5rem] md:text-[0.55rem] font-bold uppercase tracking-widest truncate", activeTab === step.id ? "text-primary-foreground" : "text-muted-foreground")}>{step.desc}</p>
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
                      key={activeTab}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.3 }}
                      className="p-6 md:p-10 lg:p-14"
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

        {/* Confirmation Protocols */}
        <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
          <DialogContent className="rounded-[2.5rem] border-border bg-card shadow-2xl p-10 max-w-lg">
            <DialogHeader className="space-y-4">
               <div className="h-16 w-16 rounded-[1.5rem] bg-destructive/10 flex items-center justify-center text-destructive border border-destructive/20 mb-2">
                  <Icon icon="ph:warning-circle-bold" className="text-3xl" />
               </div>
               <DialogTitle className="text-2xl md:text-3xl font-black tracking-tighter">Delete Employee Profile?</DialogTitle>
               <DialogDescription className="text-muted-foreground font-bold text-sm leading-relaxed uppercase tracking-wider">
                 This will permanently remove <span className="text-foreground font-black">{userData?.firstName} {userData?.lastName}</span> from the system.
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
               <DialogTitle className="text-2xl md:text-3xl font-black tracking-tighter">Save Changes?</DialogTitle>
               <DialogDescription className="text-muted-foreground font-bold text-sm leading-relaxed uppercase tracking-wider">
                 Commit the modified information to the employee record.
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
    </div>
  );
};

export default MultiStepEditUser;
