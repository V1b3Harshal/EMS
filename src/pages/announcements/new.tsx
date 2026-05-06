// src/pages/announcements/new.tsx
"use client";

import Head from "next/head";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import React, { FormEvent, useState, useRef, useCallback, useEffect } from "react";
import ReactDOM from "react-dom";

// Shadcn UI & Icons
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Icon } from "@iconify/react";
import { sileo } from "sileo";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

// Fusion Components
import { FusionInput } from "@/components/forms/fusion/FusionInput";
import { FusionSelect } from "@/components/forms/fusion/FusionSelect";
import { FusionSectionHeader } from "@/components/forms/fusion/FusionSectionHeader";

// Dynamically import React Quill for Next.js
import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";

// React Image Crop
import ReactCrop, { Crop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";

// Optional BackButton component
import BackButton from "@/components/BackButton";

// Polyfill for findDOMNode (Required for React 19 compatibility with legacy libraries like react-quill)
if (typeof window !== "undefined" && !(ReactDOM as any).findDOMNode) {
  (ReactDOM as any).findDOMNode = (instance: any) => {
    if (instance instanceof HTMLElement) return instance;
    try {
      return (instance?._reactInternalFiber || instance?._reactInternals)?.stateNode || null;
    } catch (e) {
      return null;
    }
  };
}

// Helper function to get the cropped image blob using canvas
async function getCroppedImg(image: HTMLImageElement, crop: Crop): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const pixelCropWidth = crop.width ? crop.width * scaleX : 0;
  const pixelCropHeight = crop.height ? crop.height * scaleY : 0;

  canvas.width = pixelCropWidth;
  canvas.height = pixelCropHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");

  ctx.drawImage(
    image,
    (crop.x || 0) * scaleX,
    (crop.y || 0) * scaleY,
    pixelCropWidth,
    pixelCropHeight,
    0,
    0,
    pixelCropWidth,
    pixelCropHeight
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas is empty"));
    }, "image/jpeg", 1);
  });
}

// Dynamically load React Quill to avoid SSR issues:
const ReactQuill = dynamic(() => import("react-quill"), { 
  ssr: false,
  loading: () => (
    <div className="h-[400px] w-full bg-muted/20 animate-pulse rounded-[2.5rem] border border-border flex items-center justify-center">
      <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
    </div>
  )
});

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ align: [] }],
    ["link", "code-block", "clean"],
  ],
};

export default function NewAnnouncement() {
  const router = useRouter();
  const { data: session, status } = useSession();

  const allowedRoles = ["HR", "ADMIN"];
  const isAuthorized = session?.user?.role && allowedRoles.includes(session.user.role);

  const [title, setTitle] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [pinned, setPinned] = useState(false);
  const [archived, setArchived] = useState(false);
  const [roleTarget, setRoleTarget] = useState("EVERYONE");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>({ unit: "%", x: 0, y: 0, width: 80, height: 0 });
  const [aspect, setAspect] = useState<number | undefined>(undefined);
  const [completedCrop, setCompletedCrop] = useState<Crop | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const aspectOptions = ["Free", "Square (1:1)", "Horizontal (16:9)", "Vertical (9:16)"];

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setCrop({ unit: "%", x: 0, y: 0, width: 80, height: 0 });
      setCompletedCrop(null);
    }
  }

  function clearImage() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCompletedCrop(null);
  }

  function handleAspectChange(value: string) {
    if (value === "Free") {
      setAspect(undefined);
    } else if (value.includes("1:1")) {
      setAspect(1);
    } else if (value.includes("16:9")) {
      setAspect(16/9);
    } else if (value.includes("9:16")) {
      setAspect(9/16);
    }
    setCrop({ unit: "%", x: 0, y: 0, width: 80, height: 0 });
  }

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    imgRef.current = e.currentTarget;
  }, []);

  const onCropComplete = useCallback((finalCrop: Crop) => {
    setCompletedCrop(finalCrop);
  }, []);

  const handleDispatch = async () => {
    await onSubmit();
  };

  async function onSubmit(e?: FormEvent<HTMLFormElement>) {
    if (e) e.preventDefault();
    setIsSubmitting(true);

    if (!title.trim() || !editorContent.trim()) {
      sileo.error({ title: "Validation Error", description: "Identity markers (Title and Text) must be specified." });
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("text", editorContent);

      if (pinned) formData.append("pinned", "true");
      if (archived) formData.append("archived", "true");
      if (roleTarget !== "EVERYONE") {
        formData.append("roleTargets", roleTarget);
      }

      if (selectedFile) {
        let fileToUpload: Blob = selectedFile;
        if (completedCrop && completedCrop.width && completedCrop.height && imgRef.current) {
          fileToUpload = await getCroppedImg(imgRef.current, completedCrop);
        }
        formData.append("imageFile", fileToUpload, "cropped.jpg");
      }

      const resp = await fetch("/api/announcements/create", {
        method: "POST",
        body: formData,
      });

      if (!resp.ok) {
        const errorData = await resp.json();
        throw new Error(errorData.message || "Protocol Failure");
      }

      sileo.success({ 
        title: "Broadcast Artifact Deployed", 
        description: "The announcement has been successfully registered in the central communications hub and dispatched to the targeted personnel roles." 
      });
      router.push("/announcements");
    } catch (err: any) {
      sileo.error({ 
        title: "Dispatch Failure", 
        description: `Protocol violation detected during broadcast deployment: ${err.message}` 
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) {
    if (typeof window !== "undefined") router.push("/404");
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans relative overflow-hidden pb-20">
      <Head>
        <title>EMS | Broadcast Center</title>
      </Head>

      {/* Background Accents */}
      <div className="fixed top-0 right-0 -z-10 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[140px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 -z-10 h-[400px] w-[400px] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />
      
      <main className="max-w-[1600px] mx-auto px-6 lg:px-12 py-12 relative z-10 space-y-12">
        
        {/* Header Suite */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
           <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                 <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-sm">
                    <Icon icon="ph:megaphone-bold" className="text-2xl" />
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-[0.4em] text-primary leading-none">Broadcast Systems</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground/40 mt-1">Registry Protocol v1.0.4</span>
                 </div>
              </div>
              <h1 className="text-6xl xl:text-7xl font-black tracking-tighter leading-none">
                Dispatch <span className="text-muted-foreground/20">Artifact</span>
              </h1>
           </motion.div>
           
           <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-4">
              <BackButton label="Abort Dispatch" />
              <Button 
                onClick={handleDispatch}
                disabled={isSubmitting}
                className="h-14 px-10 rounded-[1.25rem] bg-primary text-primary-foreground hover:bg-primary/90 font-black uppercase tracking-widest text-[0.7rem] shadow-2xl shadow-primary/30 flex items-center gap-3 transition-all active:scale-95"
              >
                {isSubmitting ? (
                  <>
                    <Icon icon="ph:spinner-gap-bold" className="text-xl animate-spin" />
                    Synchronizing...
                  </>
                ) : (
                  <>
                    <Icon icon="ph:paper-plane-tilt-bold" className="text-xl" />
                    Broadcast Dispatch
                  </>
                )}
              </Button>
           </motion.div>
        </div>

        <form onSubmit={onSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
          
          {/* Main Registry (Left) */}
          <div className="xl:col-span-8 space-y-10">
            <Card className="rounded-[3rem] border-border bg-card shadow-sm overflow-hidden border">
              <CardContent className="p-10 lg:p-14 space-y-12">
                <div className="space-y-10">
                  <FusionSectionHeader 
                    icon="ph:text-t-bold" 
                    title="Dispatch Content" 
                    description="Primary broadcast payload and identity markers." 
                  />
                  
                  <div className="space-y-10">
                    <FusionInput
                      label="Broadcast Subject"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Specify dispatch title..."
                      className="text-lg"
                    />

                    <div className="space-y-4">
                      <div className="flex items-center justify-between px-2 mb-2">
                        <label className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground/60">Primary Payload</label>
                        <div className="flex items-center gap-2">
                           <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                           <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground/40">Rich Text Registry Active</span>
                        </div>
                      </div>
                      <div className="rounded-[2.5rem] border border-border bg-muted/5 overflow-hidden transition-all focus-within:border-primary/30 focus-within:bg-background shadow-inner">
                        <ReactQuill
                          value={editorContent}
                          onChange={setEditorContent}
                          modules={quillModules}
                          theme="snow"
                          className="fusion-quill-large"
                          placeholder="Compose your broadcast dispatch here..."
                        />
                      </div>
                      <div className="flex items-center gap-2 pl-2">
                         <Icon icon="ph:info-bold" className="text-primary/40" />
                         <p className="text-[0.6rem] text-muted-foreground font-bold uppercase tracking-widest">Supports headings, lists, and rich text formatting.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Configuration Matrix (Right Sidebar) */}
          <div className="xl:col-span-4 space-y-8 sticky top-10">
            
            {/* Visual Artifacts (Modern Calibration UI) */}
            <Card className="rounded-[2.5rem] border-border bg-card shadow-sm overflow-hidden border group/media">
               <CardContent className="p-8 space-y-8">
                  <div className="flex items-center justify-between">
                    <FusionSectionHeader icon="ph:image-bold" title="Media Hub" description="Visual assets." />
                    {previewUrl && (
                      <button 
                        type="button" 
                        onClick={clearImage}
                        className="h-8 w-8 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center hover:bg-destructive hover:text-white transition-all shadow-sm"
                        title="Purge Image"
                      >
                         <Icon icon="ph:trash-bold" />
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-6">
                    {!previewUrl ? (
                      <div className="relative group">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        />
                        <div className="h-56 w-full rounded-[2rem] border-2 border-dashed border-border group-hover:border-primary/50 group-hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-4 bg-muted/20">
                           <div className="h-16 w-16 rounded-[1.25rem] bg-background border border-border flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:scale-110 transition-all shadow-sm">
                              <Icon icon="ph:image-plus-bold" className="text-3xl" />
                           </div>
                           <div className="text-center">
                              <p className="text-[0.7rem] font-black uppercase tracking-[0.2em] leading-none mb-2">Initialize Image</p>
                              <p className="text-[0.55rem] text-muted-foreground font-bold uppercase tracking-widest">Drag and drop or click to upload</p>
                           </div>
                        </div>
                      </div>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-6"
                      >
                        <div className="rounded-[2.5rem] overflow-hidden border border-border bg-muted/30 relative flex justify-center shadow-inner group/crop">
                          <ReactCrop
                            crop={crop}
                            onChange={(newCrop) => setCrop(newCrop)}
                            onComplete={onCropComplete}
                            aspect={aspect}
                          >
                            <img
                              src={previewUrl}
                              alt="Crop preview"
                              ref={imgRef}
                              onLoad={onImageLoad}
                              className="max-h-[400px] w-auto object-contain"
                            />
                          </ReactCrop>
                          <div className="absolute top-4 right-4 z-10 pointer-events-none opacity-0 group-hover/crop:opacity-100 transition-opacity">
                             <div className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-[0.55rem] font-black text-white uppercase tracking-widest">
                                Calibration Mode Active
                             </div>
                          </div>
                        </div>

                        <div className="p-6 rounded-[2rem] bg-muted/20 border border-border space-y-5">
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-2">
                                <Icon icon="ph:crop-bold" className="text-primary text-lg" />
                                <span className="text-[0.65rem] font-black uppercase tracking-widest text-foreground">Calibration Aspect</span>
                             </div>
                             <div className="w-40">
                               <FusionSelect
                                 options={aspectOptions}
                                 value={aspect ? (aspect === 1 ? "Square (1:1)" : aspect > 1 ? "Horizontal (16:9)" : "Vertical (9:16)") : "Free"}
                                 onValueChange={handleAspectChange}
                               />
                             </div>
                          </div>
                          <div className="flex items-center gap-2">
                             <Icon icon="ph:info-bold" className="text-primary/40" />
                             <p className="text-[0.55rem] text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
                               Drag the handles to define the visual boundaries of your artifact.
                             </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
               </CardContent>
            </Card>

            {/* Protocol Settings */}
            <Card className="rounded-[2.5rem] border-border bg-card shadow-sm overflow-hidden border">
               <CardContent className="p-8 space-y-8">
                  <FusionSectionHeader icon="ph:shield-check-bold" title="Protocols" description="Visibility & Persistence." />
                  
                  <div className="space-y-8">
                    <FusionSelect
                      label="Deployment Target"
                      options={["EVERYONE", "HR", "ADMIN", "EMPLOYEE"]}
                      value={roleTarget}
                      onValueChange={setRoleTarget}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setPinned(!pinned)}
                        className={cn(
                          "h-24 rounded-[1.75rem] border transition-all duration-500 flex flex-col items-center justify-center gap-3",
                          pinned ? "bg-primary/10 border-primary text-primary shadow-inner" : "bg-muted/30 border-border text-muted-foreground hover:bg-muted/50"
                        )}
                      >
                        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center transition-all", pinned ? "bg-primary text-primary-foreground" : "bg-muted")}>
                           <Icon icon={pinned ? "ph:push-pin-fill" : "ph:push-pin-bold"} className="text-xl" />
                        </div>
                        <span className="text-[0.6rem] font-black uppercase tracking-widest">Pin Dispatch</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setArchived(!archived)}
                        className={cn(
                          "h-24 rounded-[1.75rem] border transition-all duration-500 flex flex-col items-center justify-center gap-3",
                          archived ? "bg-accent/10 border-accent text-accent shadow-inner" : "bg-muted/30 border-border text-muted-foreground hover:bg-muted/50"
                        )}
                      >
                        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center transition-all", archived ? "bg-accent text-accent-foreground" : "bg-muted")}>
                           <Icon icon={archived ? "ph:archive-fill" : "ph:archive-bold"} className="text-xl" />
                        </div>
                        <span className="text-[0.6rem] font-black uppercase tracking-widest">Archive Log</span>
                      </button>
                    </div>
                  </div>
               </CardContent>
            </Card>

          </div>
        </form>
      </main>

      <style jsx global>{`
        .fusion-quill-large .ql-toolbar {
          border: none !important;
          background: hsl(var(--muted)/0.3);
          padding: 1.5rem !important;
          border-bottom: 1px solid hsl(var(--border)/0.5) !important;
        }
        .fusion-quill-large .ql-container {
          border: none !important;
          min-height: 450px;
          font-family: inherit;
        }
        .fusion-quill-large .ql-editor {
          padding: 3rem !important;
          font-size: 1.1rem;
          line-height: 1.8;
          color: hsl(var(--foreground));
        }
        .fusion-quill-large .ql-editor.ql-blank::before {
          left: 3rem !important;
          color: hsl(var(--muted-foreground)/0.3);
          font-style: normal;
          font-weight: 600;
          letter-spacing: -0.01em;
        }
        .fusion-quill-large .ql-snow .ql-stroke {
          stroke: hsl(var(--muted-foreground)/0.6);
          stroke-width: 2px;
        }
        .fusion-quill-large .ql-snow .ql-fill {
          fill: hsl(var(--muted-foreground)/0.6);
        }
        .fusion-quill-large .ql-snow .ql-picker {
          color: hsl(var(--muted-foreground)/0.7);
          font-weight: 800;
          text-transform: uppercase;
          font-size: 0.65rem;
          letter-spacing: 0.1em;
        }
        .fusion-quill-large .ql-snow .ql-active .ql-stroke,
        .fusion-quill-large .ql-snow .ql-active .ql-fill,
        .fusion-quill-large .ql-snow .ql-picker-label.ql-active {
          stroke: hsl(var(--primary)) !important;
          fill: hsl(var(--primary)) !important;
          color: hsl(var(--primary)) !important;
        }
      `}</style>
    </div>
  );
}
