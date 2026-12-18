-- CreateEnum
CREATE TYPE "CertificateType" AS ENUM ('INTERNSHIP', 'EXPERIENCE');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "EmploymentStatus" AS ENUM ('LEFT', 'COMPLETED', 'CURRENT', 'UNSTATED');

-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN     "designation" TEXT,
ADD COLUMN     "employmentStatus" "EmploymentStatus",
ADD COLUMN     "gender" "Gender" NOT NULL,
ADD COLUMN     "guardianName" TEXT NOT NULL,
ADD COLUMN     "relation" TEXT NOT NULL,
ADD COLUMN     "salutation" TEXT NOT NULL,
ADD COLUMN     "type" "CertificateType" NOT NULL,
ALTER COLUMN "endDate" DROP NOT NULL;

