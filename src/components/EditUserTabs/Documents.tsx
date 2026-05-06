// src/components/EditUserTabs/Documents.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { sileo } from "sileo";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

const DocumentCategories = [
  { value: "aadhaar_card", label: "Aadhaar Card" },
  { value: "pan_card", label: "PAN Card" },
  { value: "passport", label: "Passport" },
  { value: "voter_id", label: "Voter ID" },
  { value: "driving_license", label: "Driving License" },
  { value: "tenth_marksheet", label: "10th Marksheet" },
  { value: "twelfth_marksheet", label: "12th Marksheet" },
  { value: "graduation_degree", label: "Graduation Degree" },
  { value: "masters_degree", label: "Masters Degree" },
  { value: "resume", label: "Resume / CV" },
  { value: "experience_letter", label: "Experience Letter" },
  { value: "relieving_letter", label: "Relieving Letter" },
  { value: "salary_slip", label: "Salary Slip" },
  { value: "professional_certifications", label: "Professional Certifications" },
  { value: "utility_bill", label: "Utility Bill" },
  { value: "bank_statement", label: "Bank Statement" },
  { value: "portfolio", label: "Portfolio" },
  { value: "form_16", label: "Form 16" },
  { value: "medical_certificate", label: "Medical Certificate" },
  { value: "photo", label: "Personnel Photo" },
  { value: "other_documents", label: "Miscellaneous Document" }
];

interface Document {
  id: string;
  filename: string;
  fileType: string | null;
  size: number;
  dateUploaded: string;
  category: string;
  downloadUrl: string;
}

interface DocumentsSectionProps {
  userUsername: string;
  isEditMode: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function DocumentsSection({ userUsername, isEditMode }: DocumentsSectionProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState<boolean>(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("other_documents");
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const response = await fetch(`/api/registry/list?username=${userUsername}&type=PERSONNEL_DOC`);
        if (!response.ok) throw new Error("Failed to fetch documents from registry");
        const data: Document[] = await response.json();
        setDocuments(data);
      } catch (error: any) {
        sileo.error({ title: "Registry Access Failed", description: error.message });
      }
    };
    if (userUsername) fetchDocuments();
  }, [userUsername]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const validFiles = files.filter((f) => f.size <= MAX_FILE_SIZE);
      if (validFiles.length < files.length) {
        sileo.warning({ title: "Dimensional Limit Exceeded", description: "Some protocols were omitted (>10MB)." });
      }
      setSelectedFiles(validFiles);
      if (validFiles.length > 0) {
        sileo.info({ title: "Assets Staged", description: `${validFiles.length} file(s) staged for registry upload.` });
      }
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || !isEditMode) return;
    setUploading(true);
    setUploadProgress(0);
    
    try {
      const uploadedDocs: Document[] = [];
      let completed = 0;

      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append("type", "PERSONNEL_DOC");
        formData.append("username", userUsername);
        formData.append("category", selectedCategory);
        formData.append("file", file);

        const res = await fetch("/api/registry/sync", {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          // The API returns 'artifact', let's normalize it to the frontend 'Document' structure
          const newDoc = {
            ...data.artifact,
            downloadUrl: `/api/registry/download?id=${data.artifact.id}`,
            dateUploaded: new Date(data.artifact.dateCreated || new Date()).toISOString().split('T')[0]
          };
          uploadedDocs.push(newDoc);
        }
        
        completed++;
        setUploadProgress(Math.round((completed / selectedFiles.length) * 100));
      }

      setDocuments((prev) => [...prev, ...uploadedDocs]);
      setSelectedFiles([]);
      sileo.success({ 
        title: "Artifacts Archived", 
        description: `Successfully committed ${uploadedDocs.length} personnel document(s) to the secure digital registry dossier.` 
      });
    } catch (error: any) {
      sileo.error({ title: "Transmission Error", description: error.message });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isEditMode) return;
    try {
      const response = await fetch(`/api/registry/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, type: "PERSONNEL_DOC" }),
      });
      if (!response.ok) throw new Error("Registry purge failed");
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      sileo.success({ 
        title: "Artifact Purged", 
        description: "The selected personnel document has been permanently de-synchronized and removed from the digital dossier." 
      });
    } catch (err: any) {
      sileo.error({ title: "Purge Error", description: err.message });
    }
  };

  return (
    <div className="space-y-16 max-w-5xl mx-auto">
      {/* Upload Matrix */}
      <div className="relative group">
         <label 
           htmlFor="doc-upload" 
           className={cn(
             "flex flex-col items-center justify-center w-full h-80 border-2 border-dashed border-border rounded-[2.5rem] bg-muted hover:bg-muted/80 transition-all duration-500 cursor-pointer",
             !isEditMode && "opacity-50 cursor-not-allowed grayscale pointer-events-none"
           )}
         >
            <div className="flex flex-col items-center justify-center p-12 text-center">
               <div className="h-20 w-20 rounded-[2rem] bg-primary/10 flex items-center justify-center text-primary mb-6 transition-transform duration-500 group-hover:scale-110">
                  <Icon icon="ph:cloud-arrow-up-bold" className="text-4xl" />
               </div>
               <p className="text-xl font-black tracking-tight text-foreground uppercase">Deposit Personnel Artifacts</p>
               <p className="text-[0.65rem] font-black text-muted-foreground mt-3 uppercase tracking-widest opacity-60">PDF, JPEG, PNG • MAX 10MB PER FILE</p>
            </div>
            <input 
              id="doc-upload" 
              type="file" 
              multiple 
              className="hidden" 
              onChange={handleFileChange} 
              disabled={!isEditMode}
              ref={fileInputRef}
            />
            {uploading && (
              <div className="absolute inset-0 bg-background/90 backdrop-blur-sm rounded-[2.5rem] flex flex-col items-center justify-center p-12 z-20">
                 <div className="w-full max-w-md space-y-6 text-center">
                    <div className="flex justify-between text-[0.7rem] font-black uppercase tracking-widest text-primary">
                       <span>Synchronizing Registry</span>
                       <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-3 w-full bg-muted rounded-full overflow-hidden border border-border shadow-inner">
                       <motion.div initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }} className="h-full bg-primary" />
                    </div>
                 </div>
              </div>
            )}
         </label>
      </div>

      <AnimatePresence>
        {selectedFiles.length > 0 && !uploading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} className="p-10 rounded-[2.5rem] bg-primary/5 border border-primary/20 space-y-8 shadow-sm">
             <div className="flex flex-col md:flex-row items-end gap-10">
                <div className="flex-1 w-full">
                   <FusionSelect
                     label="Asset Classification"
                     value={selectedCategory}
                     onValueChange={setSelectedCategory}
                     options={DocumentCategories}
                   />
                </div>
                <Button onClick={handleUpload} className="h-16 px-12 rounded-2xl bg-primary text-primary-foreground font-black uppercase tracking-widest text-[0.7rem] shadow-lg hover:scale-105 transition-transform active:scale-95">
                   Commit {selectedFiles.length} Artifact(s)
                </Button>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="p-4 rounded-xl bg-card border border-border flex items-center gap-4 overflow-hidden shadow-sm">
                     <Icon icon="ph:file-bold" className="text-primary/40 text-xl" />
                     <span className="text-[0.6rem] font-bold text-muted-foreground truncate uppercase tracking-widest">{f.name}</span>
                  </div>
                ))}
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-10">
         <FusionSectionHeader
            icon="ph:folder-user-bold"
            title="Digital Dossier Inventory"
            description="Verified personnel artifacts & registry entries"
         />

         <div className="grid grid-cols-1 gap-6">
            <AnimatePresence mode="popLayout">
               {documents.length === 0 ? (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-24 bg-muted/30 rounded-[2.5rem] border border-border border-dashed">
                    <Icon icon="ph:files-bold" className="text-6xl text-muted-foreground/20 mb-8" />
                    <p className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground/40">No artifacts discovered in registry</p>
                 </motion.div>
               ) : (
                 documents.filter(doc => doc && doc.filename).map((doc) => (
                   <motion.div key={doc.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="flex flex-col md:flex-row items-center justify-between p-8 rounded-[2.5rem] bg-card border border-border group hover:border-primary/20 hover:shadow-md transition-all duration-500 gap-10">
                      <div className="flex items-center gap-8 flex-1 w-full min-w-0">
                         <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center text-3xl text-muted-foreground/40 border border-border group-hover:text-primary group-hover:bg-primary/5 transition-all duration-500">
                            <Icon icon={doc.filename.toLowerCase().endsWith('.pdf') ? "ph:file-pdf-bold" : "ph:file-image-bold"} />
                         </div>
                         <div className="flex-1 min-w-0">
                            <h4 className="text-lg font-black tracking-tight truncate text-foreground">{doc.filename}</h4>
                            <div className="flex items-center gap-4 mt-1">
                               <span className="text-[0.55rem] font-black bg-primary/5 px-3 py-1 rounded-full text-primary uppercase tracking-widest border border-primary/10">
                                 {doc.category.replace(/_/g, ' ')}
                               </span>
                               <span className="text-[0.55rem] font-black text-muted-foreground/40 uppercase tracking-widest">
                                 {(doc.size / (1024 * 1024)).toFixed(2)} MB • {new Date(doc.dateUploaded).toLocaleDateString()}
                               </span>
                            </div>
                         </div>
                      </div>

                      <div className="flex items-center gap-6 w-full md:w-auto">
                         <Button asChild variant="ghost" className="h-14 px-8 rounded-xl bg-muted border border-border text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all duration-500">
                            <a href={doc.downloadUrl} download className="flex items-center gap-3">
                               <Icon icon="ph:download-simple-bold" className="text-xl" />
                               <span className="text-[0.6rem] font-black uppercase tracking-widest">Download</span>
                            </a>
                         </Button>
                         {isEditMode && (
                           <Button variant="ghost" onClick={() => handleDelete(doc.id)} className="h-14 w-14 rounded-xl bg-destructive/5 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-all duration-500">
                              <Icon icon="ph:trash-bold" className="text-xl" />
                           </Button>
                         )}
                      </div>
                   </motion.div>
                 ))
               )}
            </AnimatePresence>
         </div>
      </div>
    </div>
  );
}
