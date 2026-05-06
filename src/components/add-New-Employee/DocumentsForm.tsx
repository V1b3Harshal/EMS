// src/components/add-New-Employee/DocumentsForm.tsx
"use client";

import React from "react";
import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { v4 as uuidv4 } from "uuid";
import { OnboardingData } from "@/utils/onboarding-schema";
import { cn } from "@/lib/utils";
import { validateFile } from "@/utils/fusion-file-utils";
import { sileo } from "sileo";

import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

const documentTypes = [
  { value: "aadhaar_card", label: "Aadhaar Card" },
  { value: "pan_card", label: "PAN Card" },
  { value: "passport", label: "Passport" },
  { value: "tenth_marksheet", label: "10th Marksheet" },
  { value: "twelfth_marksheet", label: "12th Marksheet" },
  { value: "graduation_degree", label: "Graduation Degree" },
  { value: "resume", label: "Resume / CV" },
  { value: "experience_letter", label: "Experience Letter" },
  { value: "salary_slip", label: "Salary Slip" },
  { value: "photo", label: "Personnel Photo" },
  { value: "other_documents", label: "Miscellaneous Document" },
];

export default function DocumentsForm() {
  const { watch, setValue } = useFormContext<OnboardingData>();
  const documents = watch("documents");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const validFiles: any[] = [];
      
      files.forEach(file => {
        const validation = validateFile(file, "document");
        if (validation.error) {
          sileo.error({ title: "Artifact Rejection", description: `${file.name}: ${validation.error}` });
        } else {
          validFiles.push({
            id: uuidv4(),
            file,
            displayName: file.name.replace(/\.[^/.]+$/, ""),
          });
        }
      });
      
      if (validFiles.length > 0) {
        const currentOthers = documents?.other_documents || [];
        setValue("documents.other_documents", [...currentOthers, ...validFiles]);
        sileo.success({ title: "Artifacts Buffered", description: `${validFiles.length} documents staged for synchronization.` });
      }
      e.target.value = "";
    }
  };

  const removeFile = (category: string, id: string) => {
    if (!documents) return;
    const cat = category as keyof typeof documents;
    const filtered = (documents[cat] as any[]).filter((doc: any) => doc.id !== id);
    setValue(`documents.${category}` as any, filtered);
  };

  const handleCategoryChange = (oldCategory: string, fileId: string, newCategory: string) => {
    if (!documents) return;
    const oldCat = oldCategory as keyof typeof documents;
    const newCat = newCategory as keyof typeof documents;
    
    const fileToMove = (documents[oldCat] as any[]).find((doc: any) => doc.id === fileId);
    if (!fileToMove) return;
    
    const filteredOld = (documents[oldCat] as any[]).filter((doc: any) => doc.id !== fileId);
    const updatedNew = [...(documents[newCat] as any[] || []), fileToMove];
    
    setValue(`documents.${oldCategory}` as any, filteredOld);
    setValue(`documents.${newCategory}` as any, updatedNew);
  };

  const allDocuments: any[] = [];
  if (documents) {
    Object.keys(documents).forEach((key) => {
      const cat = key as keyof typeof documents;
      if (Array.isArray(documents[cat])) {
        (documents[cat] as any[]).forEach((doc: any) => {
          allDocuments.push({ ...doc, category: key });
        });
      }
    });
  }

  return (
    <div className="space-y-12">
      {/* Upload Zone */}
      <div className="relative group">
         <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-border rounded-[2rem] bg-muted/30 hover:bg-muted/50 transition-all duration-500 cursor-pointer group">
            <div className="flex flex-col items-center justify-center p-8 text-center">
               <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4 transition-transform duration-500 group-hover:scale-110">
                  <Icon icon="ph:cloud-arrow-up-bold" className="text-3xl" />
               </div>
               <p className="text-lg font-black tracking-tight text-foreground uppercase">Deposit Personnel Artifacts</p>
               <p className="text-[0.55rem] font-black text-muted-foreground mt-2 uppercase tracking-widest opacity-60">PDF, JPEG, PNG • MAX 10MB PER FILE</p>
            </div>
            <input id="file-upload" type="file" multiple className="hidden" onChange={handleFileChange} />
         </label>
      </div>

      {/* Artifact Inventory */}
      <div className="space-y-8">
         <FusionSectionHeader
            icon="ph:folders-bold"
            title="Archive Registry"
            description="Classification of uploaded artifacts."
         />

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
               {allDocuments.map((doc) => (
                  <motion.div 
                    key={doc.id} 
                    layout 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    exit={{ opacity: 0, scale: 0.95 }} 
                    className="p-5 rounded-[1.75rem] bg-card border border-border shadow-sm group relative"
                  >
                     <div className="flex items-center gap-4 mb-4">
                        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                           <Icon icon="ph:file-bold" className="text-xl" />
                        </div>
                        <div className="min-w-0">
                           <p className="text-[0.65rem] font-bold text-foreground truncate">{doc.displayName}</p>
                           <p className="text-[0.55rem] font-medium text-muted-foreground uppercase tracking-widest">{(doc.file?.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                        <button 
                          onClick={() => removeFile(doc.category, doc.id)}
                          className="ml-auto h-8 w-8 rounded-lg bg-destructive/10 text-destructive opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center"
                        >
                           <Icon icon="ph:x-bold" />
                        </button>
                     </div>

                     <FusionSelect
                        label="Classification"
                        value={doc.category}
                        onValueChange={(val) => handleCategoryChange(doc.category, doc.id, val)}
                        options={documentTypes}
                     />
                  </motion.div>
               ))}
            </AnimatePresence>
            {!allDocuments.length && (
               <div className="col-span-full py-16 rounded-[2rem] border border-dashed border-border/50 bg-muted/20 flex flex-col items-center justify-center text-center">
                  <Icon icon="ph:file-x-bold" className="text-4xl text-muted-foreground/20 mb-4" />
                  <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground/40">No artifacts discovered in local buffer</p>
               </div>
            )}
         </div>
      </div>
    </div>
  );
}
