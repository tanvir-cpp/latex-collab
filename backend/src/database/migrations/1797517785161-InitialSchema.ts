import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797517785161 implements MigrationInterface {
  name = 'InitialSchema1797517785161';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "email" character varying NOT NULL,
                "name" character varying NOT NULL,
                "passwordHash" character varying NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."projects_status_enum" AS ENUM(
                'draft',
                'submitted',
                'changes_requested',
                'approved'
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "projects" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "mainFile" character varying NOT NULL DEFAULT 'main.tex',
                "status" "public"."projects_status_enum" NOT NULL DEFAULT 'draft',
                "ownerId" uuid NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_6271df0a7aed1d6c0691ce6ac50" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."ai_messages_action_enum" AS ENUM('fix_error', 'text_to_latex', 'improve', 'chat')
        `);
    await queryRunner.query(`
            CREATE TABLE "ai_messages" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "action" "public"."ai_messages_action_enum" NOT NULL,
                "prompt" text NOT NULL,
                "response" text NOT NULL,
                "provider" character varying NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_a390434d4a515ba18a41bc996c2" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_5c1cc07edb3ae3d5c0bedfccad" ON "ai_messages" ("projectId")
        `);
    await queryRunner.query(`
            CREATE TABLE "chat_messages" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "authorId" uuid,
                "fromAi" boolean NOT NULL DEFAULT false,
                "body" text NOT NULL,
                "createdAt" TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_40c55ee0e571e268b0d3cd37d10" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_8e2f3207cb839cb44d03547509" ON "chat_messages" ("projectId", "createdAt")
        `);
    await queryRunner.query(`
            CREATE TABLE "chat_reads" (
                "projectId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "lastReadAt" TIMESTAMP(3) WITH TIME ZONE NOT NULL,
                CONSTRAINT "PK_c3979969c508824eff884092244" PRIMARY KEY ("projectId", "userId")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."files_kind_enum" AS ENUM('text', 'asset')
        `);
    await queryRunner.query(`
            CREATE TABLE "files" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "path" character varying NOT NULL,
                "kind" "public"."files_kind_enum" NOT NULL DEFAULT 'text',
                "content" text NOT NULL DEFAULT '',
                "yjsState" bytea,
                "storageKey" character varying,
                "mimeType" character varying,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_0aaa25b4d2f543f005e466c4c5a" UNIQUE ("projectId", "path"),
                CONSTRAINT "PK_6c16b9093a142e0e7613b04a3d9" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "comments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "fileId" uuid NOT NULL,
                "authorId" uuid NOT NULL,
                "parentId" uuid,
                "body" text NOT NULL,
                "quote" text NOT NULL DEFAULT '',
                "anchorStart" character varying,
                "anchorEnd" character varying,
                "resolved" boolean NOT NULL DEFAULT false,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_266dea9aee3073a8a5e4d92845" ON "comments" ("projectId")
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."project_members_role_enum" AS ENUM('owner', 'editor', 'reviewer', 'viewer')
        `);
    await queryRunner.query(`
            CREATE TABLE "project_members" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "role" "public"."project_members_role_enum" NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_326b2a901eb18ac24eabc9b0581" UNIQUE ("projectId", "userId"),
                CONSTRAINT "PK_0b2f46f804be4aea9234c78bcc9" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_08d1346ff91abba68e5a637cfd" ON "project_members" ("userId")
        `);
    await queryRunner.query(`
            CREATE TABLE "project_versions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "name" character varying NOT NULL,
                "mainFile" character varying NOT NULL,
                "snapshot" jsonb NOT NULL,
                "authorId" uuid,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_0933adf663634f5c8c335e7b5e4" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_e03248bd62e51cc0dcf7c9712d" ON "project_versions" ("projectId")
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."reviews_decision_enum" AS ENUM('pending', 'approved', 'changes_requested')
        `);
    await queryRunner.query(`
            CREATE TABLE "reviews" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "projectId" uuid NOT NULL,
                "versionId" uuid NOT NULL,
                "submittedById" uuid,
                "reviewerId" uuid,
                "decision" "public"."reviews_decision_enum" NOT NULL DEFAULT 'pending',
                "note" text NOT NULL DEFAULT '',
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "decidedAt" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_ee90086bb783380da5453d240b" ON "reviews" ("projectId")
        `);
    await queryRunner.query(`
            ALTER TABLE "projects"
            ADD CONSTRAINT "FK_a8e7e6c3f9d9528ed35fe5bae33" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "ai_messages"
            ADD CONSTRAINT "FK_5c1cc07edb3ae3d5c0bedfccad1" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "ai_messages"
            ADD CONSTRAINT "FK_a3dcab02fc150142063a577b77a" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_messages"
            ADD CONSTRAINT "FK_75c3820dfc49f4e5acd43f53dcf" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_messages"
            ADD CONSTRAINT "FK_fe2f91e973181fcab44f6405815" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_reads"
            ADD CONSTRAINT "FK_7a1dd0df31b72d129dbb7282c57" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_reads"
            ADD CONSTRAINT "FK_c8dbcbc3d79c4810550bd6907e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "files"
            ADD CONSTRAINT "FK_15a7c8a5a676b9a0e0acd8209a5" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "comments"
            ADD CONSTRAINT "FK_266dea9aee3073a8a5e4d92845f" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "comments"
            ADD CONSTRAINT "FK_4070cf222bb06697cd70d6d8df6" FOREIGN KEY ("fileId") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "comments"
            ADD CONSTRAINT "FK_4548cc4a409b8651ec75f70e280" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "comments"
            ADD CONSTRAINT "FK_8770bd9030a3d13c5f79a7d2e81" FOREIGN KEY ("parentId") REFERENCES "comments"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "project_members"
            ADD CONSTRAINT "FK_d19892d8f03928e5bfc7313780c" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "project_members"
            ADD CONSTRAINT "FK_08d1346ff91abba68e5a637cfdb" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "project_versions"
            ADD CONSTRAINT "FK_e03248bd62e51cc0dcf7c9712d1" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "project_versions"
            ADD CONSTRAINT "FK_99a3e0531fb20d1755d8de8ab07" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_ee90086bb783380da5453d240b9" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_7e95e6e29c75ab94196c01d00f7" FOREIGN KEY ("versionId") REFERENCES "project_versions"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_cf0f066c384c7315d29b229dc0f" FOREIGN KEY ("submittedById") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_f9238c3e3739dc40322f577fc46" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_f9238c3e3739dc40322f577fc46"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_cf0f066c384c7315d29b229dc0f"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_7e95e6e29c75ab94196c01d00f7"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_ee90086bb783380da5453d240b9"
        `);
    await queryRunner.query(`
            ALTER TABLE "project_versions" DROP CONSTRAINT "FK_99a3e0531fb20d1755d8de8ab07"
        `);
    await queryRunner.query(`
            ALTER TABLE "project_versions" DROP CONSTRAINT "FK_e03248bd62e51cc0dcf7c9712d1"
        `);
    await queryRunner.query(`
            ALTER TABLE "project_members" DROP CONSTRAINT "FK_08d1346ff91abba68e5a637cfdb"
        `);
    await queryRunner.query(`
            ALTER TABLE "project_members" DROP CONSTRAINT "FK_d19892d8f03928e5bfc7313780c"
        `);
    await queryRunner.query(`
            ALTER TABLE "comments" DROP CONSTRAINT "FK_8770bd9030a3d13c5f79a7d2e81"
        `);
    await queryRunner.query(`
            ALTER TABLE "comments" DROP CONSTRAINT "FK_4548cc4a409b8651ec75f70e280"
        `);
    await queryRunner.query(`
            ALTER TABLE "comments" DROP CONSTRAINT "FK_4070cf222bb06697cd70d6d8df6"
        `);
    await queryRunner.query(`
            ALTER TABLE "comments" DROP CONSTRAINT "FK_266dea9aee3073a8a5e4d92845f"
        `);
    await queryRunner.query(`
            ALTER TABLE "files" DROP CONSTRAINT "FK_15a7c8a5a676b9a0e0acd8209a5"
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_reads" DROP CONSTRAINT "FK_c8dbcbc3d79c4810550bd6907e6"
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_reads" DROP CONSTRAINT "FK_7a1dd0df31b72d129dbb7282c57"
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_messages" DROP CONSTRAINT "FK_fe2f91e973181fcab44f6405815"
        `);
    await queryRunner.query(`
            ALTER TABLE "chat_messages" DROP CONSTRAINT "FK_75c3820dfc49f4e5acd43f53dcf"
        `);
    await queryRunner.query(`
            ALTER TABLE "ai_messages" DROP CONSTRAINT "FK_a3dcab02fc150142063a577b77a"
        `);
    await queryRunner.query(`
            ALTER TABLE "ai_messages" DROP CONSTRAINT "FK_5c1cc07edb3ae3d5c0bedfccad1"
        `);
    await queryRunner.query(`
            ALTER TABLE "projects" DROP CONSTRAINT "FK_a8e7e6c3f9d9528ed35fe5bae33"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_ee90086bb783380da5453d240b"
        `);
    await queryRunner.query(`
            DROP TABLE "reviews"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."reviews_decision_enum"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_e03248bd62e51cc0dcf7c9712d"
        `);
    await queryRunner.query(`
            DROP TABLE "project_versions"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_08d1346ff91abba68e5a637cfd"
        `);
    await queryRunner.query(`
            DROP TABLE "project_members"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."project_members_role_enum"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_266dea9aee3073a8a5e4d92845"
        `);
    await queryRunner.query(`
            DROP TABLE "comments"
        `);
    await queryRunner.query(`
            DROP TABLE "files"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."files_kind_enum"
        `);
    await queryRunner.query(`
            DROP TABLE "chat_reads"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_8e2f3207cb839cb44d03547509"
        `);
    await queryRunner.query(`
            DROP TABLE "chat_messages"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_5c1cc07edb3ae3d5c0bedfccad"
        `);
    await queryRunner.query(`
            DROP TABLE "ai_messages"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."ai_messages_action_enum"
        `);
    await queryRunner.query(`
            DROP TABLE "projects"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."projects_status_enum"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
  }
}
