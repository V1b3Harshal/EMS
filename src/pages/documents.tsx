// src/pages/documents.tsx
import { useSession } from "next-auth/react";
import Head from "next/head";
import { Icon } from "@iconify/react";
import DocumentsSection from "@/components/EditUserTabs/Documents";

export default function MyDocuments() {
  const { data: session } = useSession();

  if (!session) return null;

  return (
    <div className="space-y-10">
      <Head>
        <title>EMS | My Digital Dossier</title>
      </Head>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">My Digital Dossier</h1>
          <p className="text-muted-foreground font-medium uppercase tracking-[0.2em] text-[0.7rem] mt-1">Manage and access your personnel artifacts</p>
        </div>
        <div className="flex items-center gap-4 px-6 py-4 rounded-[2rem] bg-card border border-border shadow-xl">
           <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Icon icon="ph:folder-user-bold" className="text-2xl" />
           </div>
           <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Secure Repository Access Active</span>
        </div>
      </div>

      <div className="bg-card rounded-[3rem] border border-border p-10 lg:p-14 shadow-2xl">
        <DocumentsSection userUsername={session.user.username} isEditMode={true} />
      </div>
    </div>
  );
}
