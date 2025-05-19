
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding ...');

  // Seed Categories
  const categoriesData: Prisma.CategoryCreateInput[] = [
    { name: 'Stationery' },
    { name: 'Electronics' },
    { name: 'Cleaning Supplies' },
    { name: 'Textbooks' },
    { name: 'Furniture' },
  ];
  for (const catData of categoriesData) {
    await prisma.category.upsert({
      where: { name: catData.name },
      update: {},
      create: catData,
    });
  }
  console.log('Categories seeded.');

  // Seed Units
  const unitsData: Prisma.UnitCreateInput[] = [
    { name: 'Pieces' },
    { name: 'Box' },
    { name: 'Pack' },
    { name: 'Ream' },
    { name: 'Kg' },
    { name: 'Litre' },
  ];
  for (const unitData of unitsData) {
    await prisma.unit.upsert({
      where: { name: unitData.name },
      update: {},
      create: unitData,
    });
  }
  console.log('Units seeded.');

  // Seed Suppliers
  const suppliersData: Prisma.SupplierCreateInput[] = [
    { name: 'School Supplies Co.' },
    { name: 'Tech Solutions Ltd.' },
    { name: 'Office Goods Inc.' },
  ];
  for (const supData of suppliersData) {
    await prisma.supplier.upsert({
      where: { name: supData.name },
      update: {},
      create: supData,
    });
  }
  console.log('Suppliers seeded.');

  // Seed Storage Locations
  const locationsData: Prisma.StorageLocationCreateInput[] = [
    { name: 'Main Store Room', description: 'Primary storage for all goods' },
    { name: 'Science Lab Cabinet A', description: 'For science equipment' },
    { name: 'Library - Textbook Section', description: 'Textbook storage' },
  ];
  for (const locData of locationsData) {
    await prisma.storageLocation.upsert({
      where: { name: locData.name },
      update: { description: locData.description },
      create: locData,
    });
  }
  console.log('Storage Locations seeded.');

  // Seed Staff Members
  const staffData: Prisma.StaffMemberCreateInput[] = [
    { name: 'Ms. Jane Doe', role: 'Head Teacher', email: 'jane.doe@school.example.com' },
    { name: 'Mr. John Smith', role: 'Science Teacher', department: 'Science' },
    { name: 'Mrs. Alice Brown', role: 'Librarian', department: 'Library' },
    { name: 'Mr. Robert Jones', role: 'Administrator', department: 'Admin' },
  ];
  for (const staff of staffData) {
     await prisma.staffMember.upsert({
      where: { email: staff.email }, // Assuming email is unique for staff
      update: staff,
      create: staff,
    });
  }
  console.log('Staff Members seeded.');

  // Seed Grades
  const gradesData: Prisma.GradeCreateInput[] = [
    { name: 'Grade 1A', teacherInCharge: 'Ms. Doe (Placeholder)' },
    { name: 'Grade 5B', teacherInCharge: 'Mr. Smith (Placeholder)' },
    { name: 'Form 2 Blue', teacherInCharge: 'Mrs. Brown (Placeholder)' },
  ];
   for (const grade of gradesData) {
    await prisma.grade.upsert({
      where: { name: grade.name },
      update: { teacherInCharge: grade.teacherInCharge },
      create: grade,
    });
  }
  console.log('Grades seeded.');

  // Seed some sample items (assuming categories, units, etc., are created above)
  const stationeryCategory = await prisma.category.findUnique({ where: { name: 'Stationery' } });
  const piecesUnit = await prisma.unit.findUnique({ where: { name: 'Pieces' } });
  const mainStore = await prisma.storageLocation.findUnique({ where: { name: 'Main Store Room' } });
  const schoolSuppliesCo = await prisma.supplier.findUnique({ where: { name: 'School Supplies Co.' } });

  if (stationeryCategory && piecesUnit && mainStore && schoolSuppliesCo) {
    const itemsData: Prisma.ItemCreateInput[] = [
      {
        name: 'Blue Ballpoint Pens',
        description: 'Standard blue ink ballpoint pens',
        quantity: 100,
        reorderPoint: 20,
        category: { connect: { id: stationeryCategory.id } },
        unit: { connect: { id: piecesUnit.id } },
        location: { connect: { id: mainStore.id } },
        supplier: { connect: { id: schoolSuppliesCo.id } },
        userId: 'system-seed', // Placeholder or a default admin user ID
      },
      {
        name: 'A4 Exercise Books',
        description: '80-page ruled exercise books',
        quantity: 200,
        reorderPoint: 50,
        category: { connect: { id: stationeryCategory.id } },
        unit: { connect: { id: piecesUnit.id } },
        location: { connect: { id: mainStore.id } },
        userId: 'system-seed',
      },
    ];

    for (const itemData of itemsData) {
      await prisma.item.upsert({
        where: { name: itemData.name }, // Assuming item names are unique for seeding
        update: {},
        create: itemData,
      });
    }
    console.log('Sample Items seeded.');
  } else {
    console.warn('Could not seed sample items because prerequisite category, unit, location, or supplier was not found.');
  }

  console.log('Seeding finished.');
}

main()
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
