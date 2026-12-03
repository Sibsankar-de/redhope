.PHONY: help docker-up docker-down prisma prisma-migrate prisma-generate prisma-dev backend backend-dev backend-build backend-lint backend-test web web-dev web-build web-lint android android-build android-install android-test

help:
	@echo "RedHope Makefile targets:"
	@echo "  docker-up       Start PostgreSQL via Docker Compose"
	@echo "  docker-down     Stop PostgreSQL via Docker Compose"
	@echo "  prisma          Apply Prisma migrations and update DB client"
	@echo "  prisma-migrate  Apply pending Prisma migrations"
	@echo "  prisma-generate Regenerate Prisma DB client"
	@echo "  prisma-dev      Create/apply Prisma dev migration"
	@echo "  backend         Run backend API in dev mode"
	@echo "  backend-build   Build backend API"
	@echo "  backend-lint    Lint backend API"
	@echo "  backend-test    Run backend unit tests"
	@echo "  web             Run web client in dev mode"
	@echo "  web-build       Build web client"
	@echo "  web-lint        Lint web client"
	@echo "  android         Build Android debug APK"
	@echo "  android-install Install Android debug APK on connected device/emulator"
	@echo "  android-test    Run Android unit tests"

docker-up:
	docker compose up -d

docker-down:
	docker compose down

prisma: prisma-migrate prisma-generate

prisma-migrate:
	cd backend && npx prisma migrate deploy --config prisma7.config.ts

prisma-generate:
	cd backend && npx prisma generate --config prisma7.config.ts

prisma-dev:
	cd backend && npx prisma migrate dev --config prisma7.config.ts

backend:
	cd backend && npm run start:dev

backend-dev: backend

backend-build:
	cd backend && npm run build

backend-lint:
	cd backend && npm run lint

backend-test:
	cd backend && npm test

web:
	cd web_client && npm run dev

web-dev: web

web-build:
	cd web_client && npm run build

web-lint:
	cd web_client && npm run lint

android:
	cd android_app && ./gradlew assembleDebug

android-build: android

android-install:
	cd android_app && ./gradlew installDebug

android-test:
	cd android_app && ./gradlew test
