
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Placeholder for user to paste their exported localStorage data.
 * Ensure data is decrypted if it was stored encrypted.
 * Example structure:
 * const localStorageData = {
 *   categories: [ { name: "Stationery" }, { name: "Electronics" } ],
 *   units: [ { name: "Pieces" }, { name: "Box" } ],
 *   suppliers: [ { name: "School Supplies Co." } ],
 *   storageLocations: [ { name: "Main Store Room", description: "Primary storage" } ],
 *   staffMembers: [ { name: "Ms. Jane Doe", role: "Head Teacher", email: "jane.doe@example.com" } ],
 *   grades: [ { name: "Grade 1A", teacherInCharge: "Ms. Doe (Placeholder)" } ],
 *   items: [
 *     {
 *       name: "Blue Ballpoint Pens",
 *       description: "Standard blue ink",
 *       quantity: 100,
 *       reorderPoint: 20,
 *       categoryName: "Stationery", // Name of the category
 *       unitName: "Pieces",         // Name of the unit
 *       locationName: "Main Store Room", // Name of the location
 *       supplierName: "School Supplies Co.", // Name of the supplier
 *       userId: 'system-seed' // Or a relevant user identifier
 *     },
 *     // ... more items
 *   ],
 * };
 */
const localStorageData: {
  categories?: { name: string }[];
  units?: { name: string }[];
  suppliers?: { name: string }[];
  storageLocations?: { name: string, description?: string | null }[];
  staffMembers?: { name: string, role: string, email?: string | null, department?: string | null, phone?: string | null }[];
  grades?: { name: string, teacherInCharge?: string | null }[];
  items?: {
    name: string;
    description?: string | null;
    quantity: number;
    reorderPoint?: number | null;
    categoryName: string;
    unitName: string;
    locationName?: string | null;
    supplierName?: string | null;
    userId?: string;
  }[];
} = {
  // To use your localStorage data, uncomment and paste your exported JSON here.
  // For example:
  // categories: [ { name: "Exported Category 1" }, { name: "Exported Category 2" } ],
  // items: [
  //   { name: "Exported Item 1", categoryName: "Exported Category 1", unitName: "Exported Unit 1", quantity: 10, userId: "manual-seed" }
  // ]
};

async function main() {
  console.log('Start seeding ...');

  const getOrCreateEntity = async (
    entityName: 'category' | 'unit' | 'supplier' | 'storageLocation',
    name: string,
    prismaModel: any, // Prisma.CategoryDelegate etc.
    additionalData: Record<string, any> = {}
  ): Promise<{ id: string } | null> => {
    if (!name || name.trim() === "") {
      console.warn(`Skipping creation of ${entityName} due to empty name.`);
      return null;
    }
    try {
      const existing = await prismaModel.findUnique({ where: { name } });
      if (existing) return existing;

      const created = await prismaModel.create({ data: { name, ...additionalData } });
      console.log(`Created ${entityName}: ${name} (ID: ${created.id})`);
      return created;
    } catch (e: any) {
      if (e.code === 'P2002') { // Unique constraint failed
        const found = await prismaModel.findUnique({ where: { name } });
        if (found) return found;
      }
      console.error(`Error getting or creating ${entityName} "${name}":`, e.message);
      return null;
    }
  };

  // 1. Seed Categories
  const defaultCategories = ['Stationery', 'Electronics', 'Cleaning Supplies', 'Textbooks', 'Furniture', 'Uncategorized'];
  const categoryNamesToEnsure = new Set(defaultCategories);
  (localStorageData.categories || []).forEach(cat => categoryNamesToEnsure.add(cat.name));
  (localStorageData.items || []).forEach(item => item.categoryName && categoryNamesToEnsure.add(item.categoryName));

  for (const name of categoryNamesToEnsure) {
    await getOrCreateEntity('category', name, prisma.category);
  }
  console.log('Categories ensured.');

  // 2. Seed Units
  const defaultUnits = ['Pieces', 'Box', 'Pack', 'Ream', 'Kg', 'Litre', 'Each'];
  const unitNamesToEnsure = new Set(defaultUnits);
  (localStorageData.units || []).forEach(unit => unitNamesToEnsure.add(unit.name));
  (localStorageData.items || []).forEach(item => item.unitName && unitNamesToEnsure.add(item.unitName));

  for (const name of unitNamesToEnsure) {
    await getOrCreateEntity('unit', name, prisma.unit);
  }
  console.log('Units ensured.');

  // 3. Seed Suppliers
  const defaultSuppliers = ['School Supplies Co.', 'Tech Solutions Ltd.', 'Office Goods Inc.', 'General Supplier'];
  const supplierNamesToEnsure = new Set(defaultSuppliers);
  (localStorageData.suppliers || []).forEach(sup => supplierNamesToEnsure.add(sup.name));
  (localStorageData.items || []).forEach(item => item.supplierName && supplierNamesToEnsure.add(item.supplierName));

  for (const name of supplierNamesToEnsure) {
    await getOrCreateEntity('supplier', name, prisma.supplier);
  }
  console.log('Suppliers ensured.');

  // 4. Seed Storage Locations
  const defaultLocations = [{ name: 'Main Store Room', description: 'Primary storage for all goods' }, { name: 'Unassigned', description: 'Default location' }];
  const locationsToEnsureMap = new Map<string, { name: string, description?: string | null }>();
  defaultLocations.forEach(loc => locationsToEnsureMap.set(loc.name, loc));
  (localStorageData.storageLocations || []).forEach(loc => {
    if (!locationsToEnsureMap.has(loc.name)) {
      locationsToEnsureMap.set(loc.name, { name: loc.name, description: loc.description });
    }
  });
  (localStorageData.items || []).forEach(item => {
    if (item.locationName && !locationsToEnsureMap.has(item.locationName)) {
      locationsToEnsureMap.set(item.locationName, { name: item.locationName });
    }
  });

  for (const locData of locationsToEnsureMap.values()) {
    await getOrCreateEntity('storageLocation', locData.name, prisma.storageLocation, { description: locData.description });
  }
  console.log('Storage Locations ensured.');

  // 5. Seed Staff Members
  const defaultStaff = [
    { name: 'System Admin', role: 'Administrator', email: 'admin@system.local' },
    { name: 'Ms. Jane Doe', role: 'Head Teacher', email: 'jane.doe@school.example.com' },
    { name: 'Mr. John Smith', role: 'Science Teacher', department: 'Science', email: 'john.smith@school.example.com' },
  ];
  const staffToSeed = [...defaultStaff];
   (localStorageData.staffMembers || []).forEach(staff => {
    if (!staffToSeed.some(s => s.email === staff.email && staff.email)) { // only add if email is unique and present
      staffToSeed.push({ 
        name: staff.name, 
        role: staff.role, 
        email: staff.email || `imported-${staff.name.toLowerCase().replace(/\s+/g, '.')}@school.example.com`, 
        department: staff.department || undefined, 
        phone: staff.phone || undefined 
      });
    }
  });
  for (const staffData of staffToSeed) {
    await prisma.staffMember.upsert({
      where: { email: staffData.email },
      update: staffData,
      create: staffData,
    });
  }
  console.log('Staff Members seeded.');

  // 6. Seed Grades
  const defaultGrades = [
    { name: 'Grade 1A', teacherInCharge: 'Ms. Jane Doe (Placeholder)' },
    { name: 'Grade 5B', teacherInCharge: 'Mr. John Smith (Placeholder)' },
  ];
   const gradesToSeed = [...defaultGrades];
  (localStorageData.grades || []).forEach(grade => {
    if (!gradesToSeed.some(g => g.name === grade.name)) {
      gradesToSeed.push({ name: grade.name, teacherInCharge: grade.teacherInCharge || null });
    }
  });
   for (const gradeData of gradesToSeed) {
    await prisma.grade.upsert({
      where: { name: gradeData.name },
      update: { teacherInCharge: gradeData.teacherInCharge },
      create: gradeData,
    });
  }
  console.log('Grades seeded.');

  // 7. Seed Items from localStorageData.items or a default item if none provided
  if (localStorageData.items && localStorageData.items.length > 0) {
    for (const itemData of localStorageData.items) {
      const category = await getOrCreateEntity('category', itemData.categoryName, prisma.category);
      const unit = await getOrCreateEntity('unit', itemData.unitName, prisma.unit);
      const supplier = itemData.supplierName ? await getOrCreateEntity('supplier', itemData.supplierName, prisma.supplier) : null;
      const location = itemData.locationName ? await getOrCreateEntity('storageLocation', itemData.locationName, prisma.storageLocation) : null;

      if (!category || !unit) {
        console.warn(`Skipping item "${itemData.name}" due to missing Category ('${itemData.categoryName}') or Unit ('${itemData.unitName}') after lookup/creation.`);
        continue;
      }

      const itemCreateInput: Prisma.ItemCreateInput = {
        name: itemData.name,
        description: itemData.description,
        quantity: typeof itemData.quantity === 'number' ? itemData.quantity : 0,
        reorderPoint: typeof itemData.reorderPoint === 'number' ? itemData.reorderPoint : 0,
        category: { connect: { id: category.id } },
        unit: { connect: { id: unit.id } },
        location: location ? { connect: { id: location.id } } : undefined,
        supplier: supplier ? { connect: { id: supplier.id } } : undefined,
        userId: itemData.userId || 'system-seed-ls',
      };
      
      try {
        await prisma.item.upsert({
          where: { name: itemData.name },
          update: { // Define what to update if item exists, e.g., quantity or relations
            quantity: itemCreateInput.quantity,
            reorderPoint: itemCreateInput.reorderPoint,
            description: itemCreateInput.description,
            categoryId: category.id,
            unitId: unit.id,
            locationId: location?.id,
            supplierId: supplier?.id,
            userId: itemCreateInput.userId,
          },
          create: itemCreateInput,
        });
      } catch(e: any) {
        console.error(`Failed to upsert item "${itemData.name}": ${e.message}`);
      }
    }
    console.log(`${localStorageData.items.length} items from localStorageData processed.`);
  } else {
    console.log('No items found in localStorageData to seed. Seeding one default item.');
    const defaultItemData = {
        name: 'A4 Exercise Books (Default)',
        description: '80-page ruled exercise books',
        quantity: 200,
        reorderPoint: 50,
        categoryName: "Stationery",
        unitName: "Pieces",
        locationName: "Main Store Room",
        userId: 'system-seed-default',
      };
      const category = await getOrCreateEntity('category', defaultItemData.categoryName, prisma.category);
      const unit = await getOrCreateEntity('unit', defaultItemData.unitName, prisma.unit);
      const location = await getOrCreateEntity('storageLocation', defaultItemData.locationName!, prisma.storageLocation);

      if(category && unit){
          await prisma.item.upsert({
            where: { name: defaultItemData.name },
            update: {}, // No specific update for default, just ensure it exists
            create: {
                name: defaultItemData.name,
                description: defaultItemData.description,
                quantity: defaultItemData.quantity,
                reorderPoint: defaultItemData.reorderPoint,
                category: { connect: { id: category.id } },
                unit: { connect: { id: unit.id } },
                location: location ? { connect: { id: location.id } } : undefined,
                userId: defaultItemData.userId,
            },
        });
        console.log('Seeded one default item.');
      } else {
        console.warn('Could not seed default item due to missing default category or unit.');
      }
  }

  console.log('Seeding finished.');
}

main()
  .catch(async (e) => {
    console.error("Seeding failed:", e);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () =>