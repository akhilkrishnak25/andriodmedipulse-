import 'dotenv/config';
import prisma from '../config/prisma';

async function main() {
  const count = await prisma.doctor.count();
  const sample = await prisma.doctor.findMany({
    take: 5,
    select: {
      id: true,
      name: true,
      departmentId: true,
      isActive: true,
      status: true,
      hospital: { select: { id: true, name: true } },
    },
  });
  console.log('Total doctors in DB:', count);
  console.log('Sample doctors in DB:', JSON.stringify(sample, null, 2));
  await prisma.$disconnect();
}

main();
