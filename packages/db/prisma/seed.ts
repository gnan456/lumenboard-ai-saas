import { hash } from "argon2";
import { prisma } from "../src";

async function main() {
  const passwordHash = await hash("change-me-in-production");

  await prisma.organization.upsert({
    where: { slug: "northstar-labs" },
    update: {},
    create: {
      name: "Northstar Labs",
      slug: "northstar-labs",
      members: {
        create: {
          role: "OWNER",
          user: {
            create: {
              name: "Maya Chen",
              email: "maya@example.com",
              passwordHash
            }
          }
        }
      },
      projects: {
        create: {
          name: "Customer Intelligence",
          description: "Centralize research, calls, and launch notes for the GTM team.",
          documents: {
            create: {
              title: "Launch Brief",
              body: "Enterprise customers want faster onboarding, clearer usage analytics, and proactive risk alerts."
            }
          }
        }
      }
    }
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
