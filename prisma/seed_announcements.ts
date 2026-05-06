import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding historical announcements...');

  const historicalAnnouncements = [
    {
      title: 'Quantum Architecture Initiative',
      text: 'Our technical architecture department has officially initiated the Quantum-Safe encryption project. This milestone represents a significant leap forward in our personnel data security protocols, ensuring our registry remains impervious to emerging cryptographic threats.',
      imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=1000',
      dateCreated: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
      pinned: false,
      roleTargets: ['ADMIN', 'EMPLOYEE', 'HR'],
    },
    {
      title: 'HPrime Innovation Summit Recap',
      text: 'A successful conclusion to our Annual Innovation Summit. Personnel across all departments showcased over 15+ technical prototypes, ranging from automated attendance synchronization to AI-driven resource allocation. Congratulations to the winning teams.',
      imageUrl: 'https://images.unsplash.com/photo-1540575861501-7cf05a4b125a?auto=format&fit=crop&q=80&w=1000',
      dateCreated: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      pinned: true,
      roleTargets: ['ADMIN', 'EMPLOYEE', 'HR'],
    },
    {
      title: 'Navi Mumbai Technical Hub Opening',
      text: 'We are thrilled to announce the official activation of our new state-of-the-art technical headquarters in Navi Mumbai. This facility serves as the primary operational node for our engineering teams, featuring high-speed connectivity and collaborative research zones.',
      imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1000',
      dateCreated: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), // 21 days ago
      pinned: false,
      roleTargets: ['ADMIN', 'EMPLOYEE', 'HR'],
    },
    {
      title: 'AI Personnel Analytics Deployment',
      text: 'Phase 1 deployment of our internal AI personnel analytics suite is complete. Employees can now access deeper insights into their professional trajectories and productivity patterns via the enhanced Intelligence Hub dashboard.',
      imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=1000',
      dateCreated: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
      pinned: false,
      roleTargets: ['ADMIN', 'EMPLOYEE', 'HR'],
    },
    {
      title: 'Wellness Protocol 2026: Identity Balance',
      text: 'The 2026 Wellness Protocol has been synchronized. All personnel now have access to expanded mental health artifacts, ergonomic workspace optimization, and a revised leave-balance algorithm designed for optimal work-life equilibrium.',
      imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80&w=1000',
      dateCreated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      pinned: true,
      roleTargets: ['ADMIN', 'EMPLOYEE', 'HR'],
    },
  ];

  for (const ann of historicalAnnouncements) {
    await prisma.announcement.create({
      data: ann,
    });
  }

  console.log('Historical announcements seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
