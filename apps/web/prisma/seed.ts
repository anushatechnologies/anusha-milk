import { PrismaClient, MilkType, CollectionShift, ProcurementSource, ApprovalStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PERMISSIONS, ROLES } from "@dairyflow/shared";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error("Refusing to run dev seed in production or without ALLOW_DEV_SEED=true");
  }

  console.log("Seeding DairyFlow AI development database...");

  // 1. Permissions & Roles
  for (const code of PERMISSIONS) {
    const [moduleName] = code.split(":");
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, module: moduleName, description: `Permission for ${code}` },
    });
  }

  const allPerms = await prisma.permission.findMany();
  const permMap = new Map(allPerms.map((p) => [p.code, p.id]));

  const roleDefs: Array<{ code: string; name: string; perms: string[] }> = [
    { code: ROLES.SUPER_ADMIN, name: "Super Administrator", perms: [...PERMISSIONS] },
    {
      code: ROLES.PLANT_MANAGER,
      name: "Plant Manager",
      perms: PERMISSIONS.filter((p) => p !== "settings:manage"),
    },
    {
      code: ROLES.PROCUREMENT_OFFICER,
      name: "Procurement Officer",
      perms: ["dashboard:read", "farmers:read", "farmers:write", "centers:read", "procurement:read", "procurement:create", "tanks:read"],
    },
    {
      code: ROLES.QC_INSPECTOR,
      name: "Quality Control Inspector",
      perms: ["dashboard:read", "procurement:read", "quality:read", "quality:create", "quality:approve", "tanks:read", "production:read"],
    },
    {
      code: ROLES.PRODUCTION_SUPERVISOR,
      name: "Production Supervisor",
      perms: ["dashboard:read", "tanks:read", "tanks:write", "production:read", "production:create", "production:write", "packaging:read", "packaging:write", "inventory:read"],
    },
    {
      code: ROLES.DISTRIBUTOR,
      name: "Distributor",
      perms: ["orders:read", "orders:create", "retailers:read", "retailers:write"],
    },
  ];

  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name },
      create: { code: r.code, name: r.name },
    });

    for (const pCode of r.perms) {
      const permissionId = permMap.get(pCode);
      if (permissionId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId } },
          update: {},
          create: { roleId: role.id, permissionId },
        });
      }
    }
  }

  // 2. Demo Users (Dev Only)
  const devPasswordHash = await bcrypt.hash("DairyFlow@2026", 10);

  const adminUser = await prisma.user.upsert({
    where: { phone: "9800000001" },
    update: {},
    create: {
      email: "admin@dairyflow.local",
      phone: "9800000001",
      fullName: "Rajesh Kulkarni (Plant Admin)",
      passwordHash: devPasswordHash,
    },
  });

  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: ROLES.SUPER_ADMIN } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: superAdminRole.id } },
    update: {},
    create: { userId: adminUser.id, roleId: superAdminRole.id },
  });

  // 3. Collection Centers & Farmers
  const center1 = await prisma.collectionCenter.upsert({
    where: { code: "CC-001" },
    update: {},
    create: {
      code: "CC-001",
      name: "Baramati East Collection Center",
      village: "Baramati",
      address: "Plot 12, MIDC Dairy Road, Baramati",
      phone: "9811100001",
    },
  });

  const farmer1 = await prisma.farmer.upsert({
    where: { farmerCode: "FRM-0001" },
    update: {},
    create: {
      farmerCode: "FRM-0001",
      fullName: "Suresh Patil",
      phone: "9822200001",
      village: "Malegaon",
      collectionCenterId: center1.id,
      bankName: "State Bank of India",
      bankAccountLast4: "4421",
      ifscCode: "SBIN0001234",
    },
  });

  const farmer2 = await prisma.farmer.upsert({
    where: { farmerCode: "FRM-0002" },
    update: {},
    create: {
      farmerCode: "FRM-0002",
      fullName: "Anil Deshmukh",
      phone: "9822200002",
      village: "Katewadi",
      bankName: "Bank of Maharashtra",
      bankAccountLast4: "7810",
      ifscCode: "MAHB0000456",
    },
  });

  // 4. Milk Tanks
  await prisma.milkTank.upsert({
    where: { tankCode: "TNK-RAW-01" },
    update: {},
    create: {
      tankCode: "TNK-RAW-01",
      name: "Raw Milk Silo 1 (Cow)",
      capacityLiters: 2500,
      currentVolumeLiters: 1450,
      currentTempC: 4.1,
      milkType: MilkType.COW,
    },
  });

  await prisma.milkTank.upsert({
    where: { tankCode: "TNK-RAW-02" },
    update: {},
    create: {
      tankCode: "TNK-RAW-02",
      name: "Raw Milk Silo 2 (Buffalo)",
      capacityLiters: 2500,
      currentVolumeLiters: 1120,
      currentTempC: 3.9,
      milkType: MilkType.BUFFALO,
    },
  });

  // 5. Products & Variants (Milk, Curd, Paneer)
  const milkProd = await prisma.product.upsert({
    where: { code: "PRD-MILK" },
    update: {},
    create: { code: "PRD-MILK", name: "Fresh Toned Milk", category: "MILK", shelfLifeDays: 2 },
  });
  const curdProd = await prisma.product.upsert({
    where: { code: "PRD-CURD" },
    update: {},
    create: { code: "PRD-CURD", name: "Classic Dahi (Curd)", category: "CURD", shelfLifeDays: 5 },
  });
  const paneerProd = await prisma.product.upsert({
    where: { code: "PRD-PANEER" },
    update: {},
    create: { code: "PRD-PANEER", name: "Malai Paneer", category: "PANEER", shelfLifeDays: 7 },
  });

  const variants = [
    { productId: milkProd.id, sku: "MLK-500ML", name: "Toned Milk 500 ml", packSize: 500, unit: "ML", mrp: 28, basePrice: 24.5, gstPercent: 0 },
    { productId: milkProd.id, sku: "MLK-1L", name: "Toned Milk 1 L", packSize: 1, unit: "L", mrp: 54, basePrice: 48.0, gstPercent: 0 },
    { productId: milkProd.id, sku: "MLK-5L", name: "Toned Milk 5 L Can", packSize: 5, unit: "L", mrp: 260, basePrice: 232.0, gstPercent: 0 },
    { productId: curdProd.id, sku: "CRD-200G", name: "Classic Curd 200 g", packSize: 200, unit: "G", mrp: 22, basePrice: 18.5, gstPercent: 0 },
    { productId: curdProd.id, sku: "CRD-500G", name: "Classic Curd 500 g", packSize: 500, unit: "G", mrp: 48, basePrice: 41.0, gstPercent: 0 },
    { productId: curdProd.id, sku: "CRD-1KG", name: "Classic Curd 1 kg", packSize: 1, unit: "KG", mrp: 90, basePrice: 78.0, gstPercent: 0 },
    { productId: paneerProd.id, sku: "PNR-200G", name: "Malai Paneer 200 g", packSize: 200, unit: "G", mrp: 95, basePrice: 82.0, gstPercent: 5 },
    { productId: paneerProd.id, sku: "PNR-500G", name: "Malai Paneer 500 g", packSize: 500, unit: "G", mrp: 225, basePrice: 196.0, gstPercent: 5 },
    { productId: paneerProd.id, sku: "PNR-1KG", name: "Malai Paneer 1 kg", packSize: 1, unit: "KG", mrp: 430, basePrice: 380.0, gstPercent: 5 },
  ];

  for (const v of variants) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {},
      create: v,
    });
  }

  // 6. Sample Milk Collections (Dev)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.milkCollection.upsert({
    where: { receiptNumber: "REC-DEV-0001" },
    update: {},
    create: {
      receiptNumber: "REC-DEV-0001",
      collectionDate: today,
      shift: CollectionShift.MORNING,
      sourceType: ProcurementSource.FARMER_VIA_CENTER,
      farmerId: farmer1.id,
      collectionCenterId: center1.id,
      milkType: MilkType.COW,
      quantityLiters: 185.5,
      fatPercent: 4.3,
      snfPercent: 8.6,
      temperatureC: 4.4,
      ratePerLiter: 36.5,
      totalAmount: 6770.75,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedById: adminUser.id,
      approvedAt: new Date(),
    },
  });

  await prisma.milkCollection.upsert({
    where: { receiptNumber: "REC-DEV-0002" },
    update: {},
    create: {
      receiptNumber: "REC-DEV-0002",
      collectionDate: today,
      shift: CollectionShift.MORNING,
      sourceType: ProcurementSource.DIRECT_FARMER,
      farmerId: farmer2.id,
      milkType: MilkType.BUFFALO,
      quantityLiters: 142.0,
      fatPercent: 6.8,
      snfPercent: 9.1,
      temperatureC: 4.2,
      ratePerLiter: 52.0,
      totalAmount: 7384.0,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedById: adminUser.id,
      approvedAt: new Date(),
    },
  });

  // 7. Sample Distributor & Location
  await prisma.inventoryLocation.upsert({
    where: { code: "LOC-COLD-01" },
    update: {},
    create: { code: "LOC-COLD-01", name: "Main Cold Room (4°C)", type: "COLD_ROOM", tempRange: "2°C - 4°C" },
  });

  const dist1 = await prisma.distributor.upsert({
    where: { code: "DIST-001" },
    update: {},
    create: {
      code: "DIST-001",
      businessName: "Sahyadri Dairy Distributors",
      contactName: "Vikram Joshi",
      phone: "9833300001",
      gstNumber: "27AABCS1429B1ZS",
      address: "Market Yard, Pune",
      creditLimit: 250000,
      outstandingBalance: 42500,
      paymentTermsDays: 15,
    },
  });

  await prisma.retailer.createMany({
    data: [
      { distributorId: dist1.id, shopName: "Annapurna Supermart", ownerName: "Meena Shah", phone: "9844400001", routeName: "Pune South", address: "Kothrud Main Rd" },
      { distributorId: dist1.id, shopName: "FreshBasket Kirana", ownerName: "Ramesh More", phone: "9844400002", routeName: "Pune South", address: "Karve Nagar" },
    ],
    skipDuplicates: true,
  });

  console.log("DairyFlow AI dev seed completed.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
