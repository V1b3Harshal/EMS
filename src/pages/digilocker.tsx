import { useState } from "react";
import type { MediaArtifact } from "@prisma/client";
import { GetServerSideProps } from "next";
import { getProxyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@iconify/react";
import Head from "next/head";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/router";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type DigilockerFile = MediaArtifact & {
  formattedDate?: string;
};

type Props = {
  digilockerFiles: DigilockerFile[];
  username?: string;
};

export default function DigilockerPage({ digilockerFiles, username }: Props) {
  const router = useRouter();
  const [fileList, setFileList] = useState<DigilockerFile[]>(
    digilockerFiles.map(file => ({
      ...file,
      formattedDate: new Date(file.dateCreated).toLocaleDateString()
    }))
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<DigilockerFile | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!username) {
      router.push('/login');
      return;
    }
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        setUploadError("File size exceeds 5MB limit");
        return;
      }
      const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg'];
      if (!allowedTypes.includes(selectedFile.type)) {
        setUploadError("Invalid file type. Only PDF, PNG, and JPG are allowed.");
        return;
      }
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("username", username);
      setLoading(true);
      setUploadError(null);
      try {
        const response = await fetch("/api/digilocker/upload", {
          method: "POST",
          body: formData,
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Upload failed");
        }
        const newFile = await response.json();
        setFileList((prevFiles) => [
          {...newFile, formattedDate: new Date(newFile.dateCreated).toLocaleDateString()},
          ...prevFiles
        ]);
      } catch (error) {
        console.error("Error uploading file:", error);
        setUploadError(error instanceof Error ? error.message : "Failed to upload file.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDownload = async (file: DigilockerFile) => {
    try {
      const response = await fetch(`/api/registry/download?id=${file.id}`);
      if (!response.ok) throw new Error("Failed to download file");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.filename ?? "file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  const handleDelete = async (file: DigilockerFile) => {
    try {
      const response = await fetch(`/api/digilocker/delete?id=${file.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete file");
      setFileList(fileList.filter((f) => f.id !== file.id));
      setConfirmDelete(null);
    } catch (error) {
      console.error("Error deleting file:", error);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Head>
        <title>EMS | Digilocker</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">My Digilocker</h1>
          <p className="text-muted-foreground font-medium">Securely store and manage your personal documents.</p>
        </div>
        <div className="flex items-center gap-2">
           <Badge variant="secondary" className="px-3 py-1 font-bold">{fileList.length} Saved Files</Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Upload Panel */}
        <div className="lg:col-span-4">
          <Card className="rounded-[2.5rem] border-border bg-card shadow-xl overflow-hidden sticky top-10">
            <CardHeader className="bg-primary/5 border-b border-border p-8">
              <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
                <Icon icon="ph:cloud-arrow-up-bold" className="text-primary" />
                Upload Center
              </CardTitle>
              <CardDescription className="font-medium">Drag & drop your files here.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-border rounded-3xl cursor-pointer hover:bg-muted/50 hover:border-primary/30 transition-all group">
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                    <Icon icon="ph:file-plus-bold" className="text-3xl" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black uppercase tracking-widest text-primary">Browse Files</p>
                    <p className="text-[0.6rem] text-muted-foreground font-bold uppercase tracking-widest mt-1">PDF, PNG, JPG (5MB MAX)</p>
                  </div>
                </div>
                <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.png,.jpg,.jpeg" />
              </label>

              {loading && (
                <div className="space-y-3">
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div className="bg-primary h-full w-[60%] animate-pulse" />
                  </div>
                  <p className="text-[0.6rem] font-black text-center text-primary uppercase tracking-widest">Uploading Securely...</p>
                </div>
              )}

              {uploadError && (
                <div className="flex items-center gap-2 text-destructive text-xs font-bold bg-destructive/10 p-3 rounded-xl">
                  <Icon icon="ph:warning-circle-bold" className="text-lg" />
                  <span>{uploadError}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Files Panel */}
        <div className="lg:col-span-8">
          {fileList.length === 0 ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-muted/20 rounded-[2.5rem] border-2 border-dashed border-border p-12 text-center">
               <Icon icon="ph:folder-simple-dashed-bold" className="text-6xl text-muted-foreground/30 mb-4" />
               <h3 className="text-xl font-black tracking-tight mb-1">Your vault is empty</h3>
               <p className="text-muted-foreground font-medium">Upload your first document to see it here.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              <AnimatePresence mode="popLayout">
                {fileList.map((file) => (
                  <motion.div
                    key={file.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-card border border-border p-5 rounded-[2rem] flex items-center justify-between gap-4 hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center text-xl text-primary border border-border group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                        <Icon icon={(file.fileType || '').includes('pdf') ? "ph:file-pdf-bold" : (file.fileType || '').includes('image') ? "ph:file-image-bold" : "ph:file-bold"} />
                      </div>
                      <div>
                        <h2 className="font-black tracking-tight truncate max-w-[200px] sm:max-w-md">{file.filename}</h2>
                        <p className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest">{file.formattedDate}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="sm" variant="secondary" className="rounded-xl font-black h-9 px-4" onClick={() => handleDownload(file)}>
                        <Icon icon="ph:download-simple-bold" className="mr-2" />
                        GET
                      </Button>
                      <Button size="sm" variant="ghost" className="rounded-xl font-black h-9 w-9 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmDelete(file)}>
                        <Icon icon="ph:trash-bold" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Simplified Delete Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-background/80 backdrop-blur-md" onClick={() => setConfirmDelete(null)} />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative bg-card border border-border rounded-[2.5rem] p-10 max-w-sm w-full shadow-2xl space-y-6">
              <div className="h-16 w-16 rounded-3xl bg-destructive/10 flex items-center justify-center text-destructive mx-auto">
                 <Icon icon="ph:warning-bold" className="text-3xl" />
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-xl font-black tracking-tight">Erase Document?</h2>
                <p className="text-sm text-muted-foreground font-medium italic">"{confirmDelete.filename}" will be permanently removed.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="rounded-2xl font-black uppercase tracking-widest text-xs h-12" onClick={() => setConfirmDelete(null)}>Keep it</Button>
                <Button variant="destructive" className="rounded-2xl font-black uppercase tracking-widest text-xs h-12 shadow-lg shadow-destructive/20" onClick={() => handleDelete(confirmDelete)}>Erase</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const userFromProxy = await getProxyUser(context.req, context.res);
  if (userFromProxy) {
    const digilockerFiles = await prisma.mediaArtifact.findMany({
      where: { 
        userUsername: userFromProxy.username,
        category: 'digilocker'
      },
      select: { id: true, filename: true, userUsername: true, dateCreated: true, size: true, fileType: true, category: true, data: false },
    });
    return { props: { digilockerFiles: JSON.parse(JSON.stringify(digilockerFiles)), username: userFromProxy.username } };
  }
  return { props: { digilockerFiles: [], username: null } };
};
