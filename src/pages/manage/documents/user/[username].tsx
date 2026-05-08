// src/pages/manage/documents/user/[username].tsx
import Head from "next/head";
import { GetServerSideProps } from "next";
import { User, DocumentCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";
import { useState } from "react";
import BackButton from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  user: User;
  documents: any[];
};

export default function UserDocuments({ user, documents }: Props) {
  const [documentList, setDocumentList] = useState<any[]>(documents);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setUploading(true);
      setUploadError(null);

      const formData = new FormData();
      formData.append("username", user.username);
      formData.append("file", file);
      formData.append("type", "PERSONNEL_DOC");
      formData.append("category", "others");

      try {
        const response = await fetch("/api/registry/sync", {
          method: "POST",
          body: formData,
        });
        if (response.ok) {
          const data = await response.json();
          setDocumentList((prev) => [data.artifact, ...prev]);
        } else {
          throw new Error("Document upload failed");
        }
      } catch (error: any) {
        setUploadError(error.message);
      } finally {
        setUploading(false);
      }
    }
  };

  const handleDownload = (docId: string) => {
    window.open(`/api/registry/download?id=${docId}`, "_blank");
  };

  const handleDelete = async (docId: string) => {
    try {
      const response = await fetch(`/api/registry/delete?id=${docId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setDocumentList((prev) => prev.filter((doc) => doc.id !== docId));
      }
    } catch (error) {
      console.error("Document deletion failed:", error);
    }
  };

  return (
    <div className="space-y-6">
      <Head>
        <title>EMS | Documents for {user.firstName}</title>
      </Head>
      <BackButton />
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Document Management</h1>
          <p className="text-muted-foreground font-medium italic">Employee documents for {user.firstName} {user.lastName}</p>
        </div>
        
        <label className="group relative flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs cursor-pointer hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20">
          <Icon icon={uploading ? "ph:spinner-gap-bold" : "ph:plus-bold"} className={uploading ? "animate-spin" : ""} />
          {uploading ? "Uploading..." : "Upload Document"}
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
        </label>
      </div>

      {uploadError && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-2xl font-bold text-xs flex items-center gap-2">
          <Icon icon="ph:warning-circle-bold" className="text-lg" />
          {uploadError}
        </div>
      )}

      <div className="grid gap-3">
        {documentList.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 bg-muted/20 rounded-[2.5rem] border-2 border-dashed border-border opacity-50">
            <Icon icon="ph:archive-tray-light" className="text-6xl mb-4" />
            <p className="font-bold text-sm uppercase tracking-widest">No Documents Found</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {documentList.map((doc) => (
              <motion.div
                key={doc.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center justify-between p-5 bg-card border border-border rounded-3xl hover:shadow-xl transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                    <Icon icon="ph:file-text-bold" className="text-xl" />
                  </div>
                  <div>
                    <h3 className="font-black tracking-tight">{doc.filename}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[0.65rem] font-bold text-muted-foreground uppercase tracking-widest">
                        {new Date(doc.dateCreated).toLocaleDateString()}
                      </span>
                      {doc.category === "salary_slip" && (
                         <span className="text-[0.5rem] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-black uppercase tracking-widest">Financial</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" className="rounded-xl font-black h-10 px-4" onClick={() => handleDownload(doc.id)}>
                    <Icon icon="ph:download-simple-bold" className="mr-2" />
                    Download
                  </Button>
                  <Button variant="ghost" size="sm" className="rounded-xl font-black h-10 w-10 p-0 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(doc.id)}>
                    <Icon icon="ph:trash-bold" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const userFromProxy = await getProxyUser(context.req, context.res);
  if (!userFromProxy || (userFromProxy.role !== "HR" && userFromProxy.role !== "ADMIN")) {
    return { redirect: { destination: "/unauthorized", permanent: false } };
  }

  const username = context.params?.username as string;
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) return { notFound: true };

  const documents = await prisma.mediaArtifact.findMany({
    where: { userUsername: username },
    orderBy: { dateCreated: "desc" },
  });

  return {
    props: {
      user: JSON.parse(JSON.stringify(user)),
      documents: JSON.parse(JSON.stringify(documents)),
    },
  };
};