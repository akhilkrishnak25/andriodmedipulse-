import { prisma } from '../config/prisma';
import { ALL_HOSPITAL_DEPARTMENTS } from '../constants/departments';

async function main() {
  console.log('--- Starting Department & Priority Sync ---');

  // 1. Sync all 23 clinical departments to all hospitals
  const hospitals = await prisma.hospital.findMany({
    orderBy: { rating: 'desc' },
  });

  console.log(`Found ${hospitals.length} hospitals. Syncing all 23 departments...`);

  let createdDepts = 0;
  let updatedDepts = 0;

  for (let i = 0; i < hospitals.length; i++) {
    const hospital = hospitals[i];
    
    // Also set initial hospital priority (1-based ranking)
    await prisma.hospital.update({
      where: { id: hospital.id },
      data: { priority: i + 1 },
    });

    const existingDepts = await prisma.department.findMany({
      where: { hospitalId: hospital.id },
    });

    const existingSlugs = new Set(existingDepts.map((d) => d.slug.toLowerCase()));
    const existingNames = new Set(existingDepts.map((d) => d.name.toLowerCase()));

    for (const stdDept of ALL_HOSPITAL_DEPARTMENTS) {
      const match = existingDepts.find(
        (d) => d.slug.toLowerCase() === stdDept.slug.toLowerCase() || d.name.toLowerCase() === stdDept.name.toLowerCase()
      );

      if (match) {
        // Update priority and description if default
        await prisma.department.update({
          where: { id: match.id },
          data: {
            priority: stdDept.priority,
            description: match.description || stdDept.description,
            icon: match.icon || stdDept.icon,
          },
        });
        updatedDepts++;
      } else {
        // Generate hospital-scoped code prefix
        const codePrefix = hospital.code.split('-')[0] || hospital.name.slice(0, 4).toUpperCase();
        await prisma.department.create({
          data: {
            hospitalId: hospital.id,
            name: stdDept.name,
            slug: stdDept.slug,
            code: `${codePrefix}-${stdDept.code}`,
            description: stdDept.description,
            icon: stdDept.icon,
            priority: stdDept.priority,
          },
        });
        createdDepts++;
      }
    }
  }

  console.log(`✓ Departments sync completed: ${createdDepts} created, ${updatedDepts} updated across ${hospitals.length} hospitals.`);

  // 2. Initialize Lab priorities
  const labs = await prisma.lab.findMany({
    orderBy: { name: 'asc' },
  });
  console.log(`Found ${labs.length} labs. Assigning priorities 1..${labs.length}...`);
  for (let j = 0; j < labs.length; j++) {
    await prisma.lab.update({
      where: { id: labs[j].id },
      data: { priority: j + 1 },
    });
  }
  console.log('✓ Lab priorities initialized.');

  console.log('--- Department & Priority Sync Finished Successfully ---');
}

main()
  .catch((e) => {
    console.error('Sync failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
