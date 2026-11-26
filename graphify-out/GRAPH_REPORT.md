# Graph Report - Bjj-App  (2026-11-26)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3579 nodes · 8756 edges · 295 communities (129 shown, 166 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 274 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f6c38334`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App · Demo Backend
- App · App State
- API · dependencies
- App · Models
- App · Models + Backend
- App · Strings
- Expo app (old) · expo router
- Shared contract · media
- API · redis throttler storage
- App · Drill Player
- API · prisma service
- API · admin controller
- Drill tools · pose
- API · oauth verifier service
- App · Theme
- App · English texts
- App · Spanish texts
- App · Hebrew texts
- App · Portuguese texts
- Shared contract · coach
- API · assignments service
- App · Russian texts
- App · App State + Backend
- App · Components
- Expo app (old) · (tabs)/index
- Expo app (old) · dependencies
- Shared contract · admin
- Expo app (old) · [academy Id]/[class Id]
- API · timetable service
- Repo · tsconfig base
- App · Http Backend
- Expo app (old) · queries
- App · Models + Backend (2)
- CI · ci
- API · attendance service
- API · auth controller
- App · Drills
- API · academies controller
- App · Strings + Data Test
- Shared contract · dependencies
- App · Sign In Screen
- Admin site · dependencies
- API database · import
- API database · migration 0 init
- API · admin content service
- App · Time
- API · progress service
- App · Library Screens
- Admin site · ui
- API · tokens service
- Expo app (old) · app
- Expo app (old) · social
- Expo app (old) · technique body
- API · users service
- App · App State (2)
- Admin site · api
- API · media provider
- API · programs admin service
- API · content access
- API · techniques service
- Admin site · Drills
- API · timetable math
- API · password reset service
- Expo app (old) · assign
- Scripts · doctor
- App emulator test · Demo Smoke Test
- Admin site · tsconfig
- API · translations service
- API · entitlements service
- Expo app (old) · coach
- App tests · Server Content Test
- App · Models + Demo Backend
- Repo · dependencies
- Admin site · Programs
- API · users admin service
- Expo app (old) · timetable/[academy Id]
- App · Platform Auth
- Shared contract · catalog
- API · attendance math
- API · apple tokens service
- App · Drills (2)
- Expo app (old) · shoot
- CI · android
- Infra · docker compose
- Scripts · web phone
- API database · migration 2 attendance
- API database · migration 0 init (2)
- Shared contract · attendance
- App Android · Main Activity
- Scripts · smoke
- API · dependencies (2)
- API database · parse
- Shared contract · admin + admin controller
- API · roles guard
- API · drills service
- Expo app (old) · [slug]/index
- App · Demo Backend + Models
- Repo · turbo
- API · revenuecat service
- App tests · Auth Test
- App tests · I18n Test
- Infra · docker compose (2)
- Infra · docker compose (3)
- Infra · docker compose (4)
- Infra · docker compose (5)
- Expo app (old) · dependencies + package
- Admin site · Techniques
- API database · migration 0 init + migration 6 password reset
- Expo app (old) · metro config js
- CI · android (2)
- API database · seed
- API · billing controller
- App iOS · Platform ios
- CI · android (3)
- Infra · docker compose (6)
- Infra · docker compose (7)
- API database · migration 1 assignment completion
- API · offerings controller
- API · programs controller
- Infra · docker compose (8)
- API database · migration 0 init (3)
- API database · migration 0 init (4)
- API database · migration 0 init (5)
- API · positions controller
- Drill tools · pose d mts
- App · Models + Backend (3)
- App tests · Drill Test
- Expo app (old) · purchases web
- Expo app (old) · dependencies (2)
- API database · migration 5 admin content
- API · health controller
- Expo app (old) · expo apple authentication
- Expo app (old) · tsconfig
- CI · android (4)
- CI · android (5)
- API · nest cli
- API · techniques service + techniques controller
- App Android · Platform android
- App · Models + Backend (4)
- Expo app (old) · secure store web
- CI · android (6)
- Infra · docker compose (9)
- API · jwt auth guard
- Expo app (old) · expo constants
- Expo app (old) · expo secure store
- API database · migration 0 init (6)
- API database · migration 0 init (7)
- API · programs service
- API · progress controller
- App tests · Data Test
- Expo app (old) · expo crypto
- Expo app (old) · google signin
- CI · android (7)
- App · Coach Screens
- Expo app (old) · react native purchases
- Repo · pnpm workspace yaml
- App · Localize
- Drill tools · pose d mts (2)
- Drill tools · pose d mts (3)

## God Nodes (most connected - your core abstractions)
1. `AuthenticatedUser` - 80 edges
2. `DemoBackend` - 79 edges
3. `@nestjs/common` - 78 edges
4. `CurrentUser` - 68 edges
5. `Strings` - 65 edges
6. `HttpBackend` - 61 edges
7. `Ru` - 59 edges
8. `En` - 58 edges
9. `Es` - 58 edges
10. `He` - 58 edges

## Surprising Connections (you probably didn't know these)
- `typescript@5.7.3` --declares--> `typescript`  [EXTRACTED]
  apps/mobile/package.json → package.json
- `typescript@5.7.3` --declares--> `typescript`  [EXTRACTED]
  apps/admin/package.json → package.json
- `AuthenticatedUser` --references--> `PlatformRole`  [EXTRACTED]
  apps/api/src/auth/types.ts → packages/shared/src/enums.ts
- `Props` --references--> `AthleteAssignment`  [EXTRACTED]
  apps/mobile/src/components/AssignmentCard.tsx → packages/shared/src/training.ts
- `Props` --references--> `Belt`  [EXTRACTED]
  apps/mobile/src/components/BeltChip.tsx → packages/shared/src/enums.ts

## Import Cycles
- None detected.

## Communities (295 total, 166 thin omitted)

### Community 0 - "App · Demo Backend"
Cohesion: 0.07
Nodes (13): DemoBackend, Assign, ClassRecord, Lesson, LoggedSession, Module, CreateAssignmentInput, CreateTrainingSessionInput (+5 more)

### Community 1 - "App · App State"
Cohesion: 0.05
Nodes (14): friendlyMessage(), ServerContent, AuthPage, FORGOT, RESET, SIGN_IN, SIGN_UP, Load (+6 more)

### Community 2 - "API · dependencies"
Cohesion: 0.05
Nodes (58): dependencies, argon2@^0.41.1, dotenv@^16.4.7, @fastify/helmet@^13.0.1, ioredis@^5.4.2, jose@^5.9.6, @nestjs/common@^11.0.1, @nestjs/core@^11.0.1 (+50 more)

### Community 3 - "App · Models"
Cohesion: 0.05
Nodes (29): AssignableAthlete, Belt, BLACK, BLUE, BROWN, CORAL, PURPLE, RED (+21 more)

### Community 4 - "App · Models + Backend"
Cohesion: 0.07
Nodes (43): Member, AcademyRole, ATHLETE, COACH, OWNER, AssignmentStatus, ASSIGNED, COMPLETED (+35 more)

### Community 6 - "Expo app (old) · expo router"
Cohesion: 0.07
Nodes (36): CreateAcademyScreen(), slugify(), styles, queryClient, RootLayout(), PaywallScreen(), styles, client (+28 more)

### Community 7 - "Shared contract · media"
Cohesion: 0.07
Nodes (18): ACADEMY_ROLES_KEY, AcademyRoleGuard, AcademyRoleModule, AttendanceModule, OptionalUser, ZodBody, ZodQuery, MediaController (+10 more)

### Community 8 - "API · redis throttler storage"
Cohesion: 0.05
Nodes (18): AcademiesModule, AdminModule, AppModule, AssignmentsModule, AuthModule, ConfigModule, MailModule, PrismaModule (+10 more)

### Community 9 - "App · Drill Player"
Cohesion: 0.05
Nodes (6): arrow(), bones(), figurePart(), Look, card(), StreakTile()

### Community 10 - "API · prisma service"
Cohesion: 0.11
Nodes (20): publishedAtFor(), Row, rowSelect, full, AuditService, isNotFound(), isUniqueViolation(), drillProblems() (+12 more)

### Community 11 - "API · admin controller"
Cohesion: 0.15
Nodes (3): AdminController, CurrentUser, AuthenticatedUser

### Community 12 - "Drill tools · pose"
Cohesion: 0.06
Nodes (43): Bones(), lerpAngle(), lerpFigure(), LOOK, Part(), path(), data, expected (+35 more)

### Community 13 - "API · oauth verifier service"
Cohesion: 0.09
Nodes (24): AppleRefreshGrant, Call, json(), tokenReply(), ClientContext, APPLE_JWKS, audienceOf(), EXPO_GO_BUNDLE_ID (+16 more)

### Community 14 - "App · Theme"
Cohesion: 0.05
Nodes (7): App(), beltColor(), BjjTheme(), lexend(), Palette, Space, tierColor()

### Community 19 - "Shared contract · coach"
Cohesion: 0.10
Nodes (32): changeRoleSchema, createAcademySchema, joinAcademySchema, BELT_ORDER, beltRank(), INACTIVE_AFTER_DAYS, isInactive(), lastTrainedTime() (+24 more)

### Community 20 - "API · assignments service"
Cohesion: 0.08
Nodes (12): assignmentTitle(), isOverdue(), OPEN_STATUSES, NOW, AssignmentsController, AssignmentsService, CoachAssignmentsController, CoachAssignment (+4 more)

### Community 22 - "App · App State + Backend"
Cohesion: 0.09
Nodes (7): Backend, deviceLanguageCode(), KeyValueStore, AppState, MemoryStore, MainViewController(), IosKeyValueStore

### Community 23 - "App · Components"
Cohesion: 0.23
Nodes (33): MainShell(), rememberLoad(), Avatar(), BeltChip(), Centered(), ConfirmDialog(), EmptyBlock(), Label() (+25 more)

### Community 24 - "Expo app (old) · (tabs)/index"
Cohesion: 0.13
Nodes (30): FILTERS, styles, FILTERS, LibraryScreen(), Mode, MODES, ProgramList(), styles (+22 more)

### Community 25 - "Expo app (old) · dependencies"
Cohesion: 0.07
Nodes (38): dependencies, expo@~54.0.37, expo-apple-authentication@~8.0.8, expo-constants@~18.0.14, expo-crypto@~15.0.9, expo-linking@~8.0.12, @expo/metro-runtime@~6.1.2, expo-router@~6.0.24 (+30 more)

### Community 26 - "Shared contract · admin"
Cohesion: 0.09
Nodes (35): techniqueListQuery, uuid, AdminEntitlement, adminListQuerySchema, adminTechniqueSchema, adminUserQuerySchema, auditQuerySchema, drillInputSchema (+27 more)

### Community 27 - "Expo app (old) · [academy Id]/[class Id]"
Cohesion: 0.12
Nodes (27): CoachAssignmentsScreen(), AthleteScreen(), firstName(), Section(), Stat(), styles, markLabel(), RegisterScreen() (+19 more)

### Community 28 - "API · timetable service"
Cohesion: 0.10
Nodes (8): TimetableController, TimetableService, AcademySettingsInput, OpenTimetableClassInput, Timetable, TimetableDayQuery, TimetableSlot, TimetableSlotInput

### Community 29 - "Repo · tsconfig base"
Cohesion: 0.06
Nodes (32): compilerOptions, baseUrl, emitDecoratorMetadata, experimentalDecorators, module, moduleResolution, outDir, rootDir (+24 more)

### Community 30 - "App · Http Backend"
Cohesion: 0.15
Nodes (3): HttpBackend, CreateAcademyInput, CreatedAcademy

### Community 31 - "Expo app (old) · queries"
Cohesion: 0.13
Nodes (29): ClassListScreen(), START_OPTIONS, styles, submit(), ProfileScreen(), confirmDelete(), signOut(), styles (+21 more)

### Community 32 - "App · Models + Backend (2)"
Cohesion: 0.09
Nodes (20): ApiException, Program, Tech, AccessTier, ELITE, FREE, PRO, Session (+12 more)

### Community 33 - "CI · ci"
Cohesion: 0.06
Nodes (32): env, runs-on, services, steps, DATABASE_URL, JWT_SECRET, POSTGRES_DB, POSTGRES_PASSWORD (+24 more)

### Community 34 - "API · attendance service"
Cohesion: 0.10
Nodes (7): AttendanceController, AttendanceService, ClassAttendance, ClassQuery, ClassSessionSummary, CreateClassInput, MarkAttendanceInput

### Community 35 - "API · auth controller"
Cohesion: 0.19
Nodes (13): AuthController, clientContext(), Public(), RequestWithUser, AuthTokens, forgotPasswordSchema, loginSchema, passwordSchema (+5 more)

### Community 36 - "App · Drills"
Cohesion: 0.12
Nodes (13): Bones, deg(), extent(), Figure, Joints, joints(), lerp(), lerpAngle() (+5 more)

### Community 37 - "API · academies controller"
Cohesion: 0.12
Nodes (3): AcademiesController, AcademiesService, AcademyRoles()

### Community 38 - "App · Strings + Data Test"
Cohesion: 0.12
Nodes (9): localized(), I18n, Language, ENGLISH, HEBREW, PORTUGUESE, RUSSIAN, SPANISH (+1 more)

### Community 39 - "Shared contract · dependencies"
Cohesion: 0.08
Nodes (27): typescript@5.7.3, devDependencies, prettier@3.4.2, turbo@2.3.3, typescript@5.7.3, engines, node, typescript (+19 more)

### Community 40 - "App · Sign In Screen"
Cohesion: 0.21
Nodes (14): AuthRules, Field(), LinkButton(), AuthForm, backRow(), Divider(), errorLine(), ForgotPage() (+6 more)

### Community 41 - "Admin site · dependencies"
Cohesion: 0.08
Nodes (27): dependencies, react@18.3.1, react-dom@18.3.1, react-router-dom@6.28.0, devDependencies, @bjj/shared@workspace:*, @types/react-dom@18.3.1, typescript@5.7.3 (+19 more)

### Community 42 - "API database · import"
Cohesion: 0.14
Nodes (24): AuthoredFields, authoredFields(), BELT_TAG_SLUGS, beltTag(), ExistingTechnique, importCurriculum(), ImportOptions, ImportReport (+16 more)

### Community 43 - "API database · migration 0 init"
Cohesion: 0.12
Nodes (27): "AcademyMembership", AcademyMembership_academyId_role_idx, AcademyMembership_academyId_userId_key, AcademyMembership_userId_role_idx, "AuditLog", AuditLog_actorId_createdAt_idx, AuditLog_subject_createdAt_idx, "Device" (+19 more)

### Community 44 - "API · admin content service"
Cohesion: 0.14
Nodes (9): AdminContentService, AdminPosition, AdminStats, AdminTag, AdminTechnique, AdminTechniqueInput, AdminTechniqueRow, PositionInput (+1 more)

### Community 45 - "App · Time"
Cohesion: 0.10
Nodes (7): deviceZone(), formatMinute(), iso(), parseTime(), shortDate(), weekdayShort(), TimeTest

### Community 46 - "API · progress service"
Cohesion: 0.11
Nodes (10): COMPLETION_RATIO, resolveProgress(), StoredProgress, ProgressController, countStreakWeeks(), isoWeekKey(), ProgressService, CreateTrainingSessionInput (+2 more)

### Community 47 - "App · Library Screens"
Cohesion: 0.21
Nodes (24): drawPose(), DrillPlayer(), StepPicture(), Muted(), TierBadge(), Title(), drillLabel(), label() (+16 more)

### Community 48 - "Admin site · ui"
Cohesion: 0.29
Nodes (20): qs(), date(), day(), Loading(), Pager(), Pill(), useLoad(), words() (+12 more)

### Community 49 - "API · tokens service"
Cohesion: 0.12
Nodes (6): AuthService, clampName(), TokensService, LoginInput, RegisterInput, SocialLoginInput

### Community 50 - "Expo app (old) · app"
Cohesion: 0.08
Nodes (25): backgroundColor, adaptiveIcon, package, usesNonExemptEncryption, typedRoutes, expo, android, experiments (+17 more)

### Community 51 - "Expo app (old) · social"
Cohesion: 0.14
Nodes (17): SignInScreen(), run(), social(), submit(), styles, GoogleModule, isAppleAvailable(), isGoogleAvailable() (+9 more)

### Community 52 - "Expo app (old) · technique body"
Cohesion: 0.16
Nodes (20): LessonScreen(), styles, Section(), styles, TechniqueScreen(), isPlaybackTicket(), useLessonProgress(), usePlayback() (+12 more)

### Community 53 - "API · users service"
Cohesion: 0.11
Nodes (4): UsersController, registerDeviceSchema, UpdateProfileInput, UsersService

### Community 54 - "App · App State (2)"
Cohesion: 0.08
Nodes (20): Navigator, Route, Assign, Athlete, Classes, CoachAssignments, CreateAcademy, Lesson (+12 more)

### Community 55 - "Admin site · api"
Cohesion: 0.18
Nodes (17): forgotPassword(), hasSession(), memory, refresh(), resetPassword(), Session, setSignedOutHandler(), signIn() (+9 more)

### Community 56 - "API · media provider"
Cohesion: 0.12
Nodes (7): CloudflareStreamProvider, MediaModule, DirectUpload, MEDIA_PROVIDER, MediaProvider, SignedPlayback, MediaService

### Community 58 - "API · programs admin service"
Cohesion: 0.22
Nodes (8): isPermutation(), ProgramsAdminService, AdminLesson, AdminModule, AdminProgram, LessonInput, ModuleInput, ProgramInput

### Community 59 - "API · content access"
Cohesion: 0.17
Nodes (14): toListItem(), isPlayable(), isPlayableWithPurchase(), isVisible(), playableWhere(), ReleaseFields, content(), NOW (+6 more)

### Community 60 - "API · techniques service"
Cohesion: 0.20
Nodes (12): listSelect, orderFor(), searchClauses(), TechniqueRow, buildPage(), cursorArgs(), takeWithProbe(), visibleProgramWhere() (+4 more)

### Community 61 - "Admin site · Drills"
Cohesion: 0.22
Nodes (18): DrillPlayer(), PoseSvg(), resolveDrill(), ConfirmButton(), Problems(), useSave(), BasePoses(), changesOf() (+10 more)

### Community 62 - "API · timetable math"
Cohesion: 0.24
Nodes (16): addDays(), dayBounds(), formatMinute(), formatters, isValidTimeZone(), LocalDate, localDateIn(), localHourIn() (+8 more)

### Community 63 - "API · password reset service"
Cohesion: 0.16
Nodes (10): EMAIL, hashCode(), newCode(), PasswordResetService, resetEmail(), sameHash(), MailService, EmailLocale (+2 more)

### Community 64 - "Expo app (old) · assign"
Cohesion: 0.12
Nodes (12): AssignScreen(), ContentMode, DUE_PRESETS, Label(), PickerItem, styles, TargetMode, ApiError (+4 more)

### Community 65 - "Scripts · doctor"
Cohesion: 0.10
Nodes (12): behind, branch, COMPOSE, composeFile, docker, head, nodeMajor, notes (+4 more)

### Community 67 - "Admin site · tsconfig"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, baseUrl, isolatedModules, jsx, lib, module, moduleResolution (+11 more)

### Community 68 - "API · translations service"
Cohesion: 0.16
Nodes (5): AppDataController, SourceCollector, TranslationsService, ContentLocale, DrillLibraryResponse

### Community 69 - "API · entitlements service"
Cohesion: 0.15
Nodes (5): EntitlementGuard, EntitlementsController, cacheKey(), EntitlementsService, EntitlementSummary

### Community 70 - "Expo app (old) · coach"
Cohesion: 0.19
Nodes (15): RosterScreen(), SORTS, styles, CoachDashboard(), CoachScreen(), StatTile(), styles, TabsLayout() (+7 more)

### Community 71 - "App tests · Server Content Test"
Cohesion: 0.17
Nodes (3): AdminAcademy, Timetable, ServerContentTest

### Community 72 - "App · Models + Demo Backend"
Cohesion: 0.16
Nodes (9): AttendanceEntry, AttendanceRow, AttendanceStatus, ABSENT, EXCUSED, LATE, PRESENT, ClassAttendance (+1 more)

### Community 73 - "Repo · dependencies"
Cohesion: 0.11
Nodes (19): scripts, admin, build, curriculum:import, db:down, db:up, dev, doctor (+11 more)

### Community 74 - "Admin site · Programs"
Cohesion: 0.22
Nodes (16): api(), ApiError, onSignedOut(), showToast(), toast(), blank, Curriculum(), emptyLesson (+8 more)

### Community 75 - "API · users admin service"
Cohesion: 0.23
Nodes (5): UsersAdminService, AdminAcademyRow, AdminUserDetail, AdminUserQuery, AdminUserRow

### Community 76 - "Expo app (old) · timetable/[academy Id]"
Cohesion: 0.20
Nodes (14): DURATIONS, RULESET_LABEL, RULESETS, styles, TimetableScreen(), add(), confirmRemove(), useAddTimetableSlot() (+6 more)

### Community 77 - "App · Platform Auth"
Cohesion: 0.18
Nodes (4): GoogleAuth, NoPlatformAuth, PlatformAuth, ProviderAccount

### Community 78 - "Shared contract · catalog"
Cohesion: 0.16
Nodes (14): Props, AdminProgramRow, ProgramDetail, ProgramModuleView, TechniqueDetail, TechniqueListItem, techniqueQuerySchema, UpsertTechniqueInput (+6 more)

### Community 79 - "API · attendance math"
Cohesion: 0.29
Nodes (11): defaultClassTitle(), RECENT_CLASS_WINDOW, at(), classes(), records(), summarizeAttendance(), tallyClass(), AttendanceRow (+3 more)

### Community 80 - "API · apple tokens service"
Cohesion: 0.19
Nodes (3): AppleTokensService, errorOf(), TestAppleTokens

### Community 81 - "App · Drills (2)"
Cohesion: 0.24
Nodes (7): Arrow, Drill, DrillLibrary, DrillStep, Frame, frameFor(), Pose

### Community 82 - "Expo app (old) · shoot"
Cohesion: 0.15
Nodes (10): playwright-core@^1.49.1, call(), fixtures(), here, OUT, PORT, proxyApi(), server (+2 more)

### Community 83 - "CI · android"
Cohesion: 0.13
Nodes (15): with, api-level, arch, disable-animations, distribution, emulator-options, if-no-files-found, java-version (+7 more)

### Community 84 - "Infra · docker compose"
Cohesion: 0.13
Nodes (15): environment, API_URL, APPLE_CLIENT_IDS, APPLE_KEY_ID, APPLE_PRIVATE_KEY_PEM, APPLE_TEAM_ID, CORS_ORIGINS, GOOGLE_CLIENT_IDS (+7 more)

### Community 85 - "Scripts · web phone"
Cohesion: 0.18
Nodes (9): @vitejs/plugin-react@4.3.4, @vitejs/plugin-react, pickLanAddress(), PRIVATE, repoRoot, child, origins, repoRoot (+1 more)

### Community 86 - "API database · migration 2 attendance"
Cohesion: 0.23
Nodes (12): "Academy", Academy_inviteCode_key, Academy_slug_key, "Attendance", Attendance_classSessionId_status_idx, Attendance_classSessionId_userId_key, Attendance_userId_status_idx, "ClassSession" (+4 more)

### Community 87 - "API database · migration 0 init (2)"
Cohesion: 0.14
Nodes (14): "Favorite", Favorite_techniqueId_idx, "Note", Note_userId_techniqueId_idx, "Position", Position_slug_key, "Technique", Technique_academyId_idx (+6 more)

### Community 88 - "Shared contract · attendance"
Cohesion: 0.16
Nodes (12): pending(), ROWS, academySettingsSchema, AttendanceEdits, classQuerySchema, createClassSchema, markAttendanceSchema, openTimetableClassSchema (+4 more)

### Community 89 - "App Android · Main Activity"
Cohesion: 0.19
Nodes (3): MainActivity, OnBackPressedCallback, AndroidKeyValueStore

### Community 90 - "Scripts · smoke"
Cohesion: 0.18
Nodes (10): BASE, call(), grantTier(), gymToday, listAll(), locked, paid, psql() (+2 more)

### Community 91 - "API · dependencies (2)"
Cohesion: 0.15
Nodes (13): scripts, admin:grant, build, curriculum:import, dev, postinstall, prisma:deploy, prisma:generate (+5 more)

### Community 92 - "API database · parse"
Cohesion: 0.23
Nodes (7): CurriculumError, LEVEL_BY_BELT, parseBatch(), readCurriculum(), RULESETS, DOCS, TYPES

### Community 93 - "Shared contract · admin + admin controller"
Cohesion: 0.21
Nodes (5): AdminAuditEntry, AdminListQuery, AdminTranslationRow, AuditQuery, TranslationQuery

### Community 94 - "API · roles guard"
Cohesion: 0.23
Nodes (7): AdminOnly(), Roles(), ROLES_KEY, RolesGuard, AccessTokenClaims, PlatformRole, @nestjs/throttler

### Community 95 - "API · drills service"
Cohesion: 0.31
Nodes (4): DrillsService, AdminDrill, DrillInput, DrillPose

### Community 96 - "Expo app (old) · [slug]/index"
Cohesion: 0.24
Nodes (8): formatDate(), LessonRow(), ProgramScreen(), styles, useEnroll(), nextLesson(), ProgramLesson, programProgress()

### Community 97 - "App · Demo Backend + Models"
Cohesion: 0.22
Nodes (4): AcademyDetail, CreateClassInput, TimetableSlotInput, defaultClassTitle()

### Community 98 - "Repo · turbo"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 99 - "API · revenuecat service"
Cohesion: 0.33
Nodes (4): RevenueCatService, Props, RevenueCatEvent, AccessTier

### Community 102 - "Infra · docker compose (2)"
Cohesion: 0.17
Nodes (12): container_name, depends_on, image, ports, restart, mailpit, migrate, redis (+4 more)

### Community 103 - "Infra · docker compose (3)"
Cohesion: 0.17
Nodes (12): postgres, ADMIN_EMAIL, ADMIN_PASSWORD, DATABASE_URL, command, container_name, depends_on, environment (+4 more)

### Community 104 - "Infra · docker compose (4)"
Cohesion: 0.17
Nodes (12): EXPO_NO_TELEMETRY, EXPO_OFFLINE, REACT_NATIVE_PACKAGER_HOSTNAME, container_name, environment, image, ports, profiles (+4 more)

### Community 105 - "Infra · docker compose (5)"
Cohesion: 0.21
Nodes (12): interval, retries, test, timeout, healthcheck, command, container_name, healthcheck (+4 more)

### Community 106 - "Expo app (old) · dependencies + package"
Cohesion: 0.18
Nodes (11): @types/react@18.3.12, @types/react, devDependencies, jest@^29.7.0, react-native-web@^0.21.0, ts-jest@^29.2.5, @types/react@~19.1.0, typescript@5.7.3 (+3 more)

### Community 107 - "Admin site · Techniques"
Cohesion: 0.33
Nodes (10): Field(), LinesField(), blank, fromLocal(), Relations(), TechniqueEditPage(), submit(), toInput() (+2 more)

### Community 108 - "API database · migration 0 init + migration 6 password reset"
Cohesion: 0.20
Nodes (10): "Collection", Collection_userId_idx, "CollectionItem", "Profile", Profile_userId_key, "User", User_createdAt_idx, User_email_key (+2 more)

### Community 110 - "Expo app (old) · metro config js"
Cohesion: 0.18
Nodes (8): config, { getDefaultConfig }, path, workspaceRoot, esbuild@^0.25.0, app, here, esbuild

### Community 111 - "CI · android (2)"
Cohesion: 0.18
Nodes (10): concurrency, cancel-in-progress, group, defaults, run, env, GOOGLE_WEB_CLIENT_ID, jobs (+2 more)

### Community 112 - "API database · seed"
Cohesion: 0.27
Nodes (8): main(), POSITIONS, prisma, seedAdmin(), seedAppData(), seedPrograms(), TAGS, TECHNIQUES

### Community 115 - "CI · android (3)"
Cohesion: 0.31
Nodes (10): steps, GH_TOKEN, steps, steps, env, id, if, name (+2 more)

### Community 116 - "Infra · docker compose (6)"
Cohesion: 0.20
Nodes (9): container_name, image, ports, restart, name, services, mailpit, volumes (+1 more)

### Community 117 - "Infra · docker compose (7)"
Cohesion: 0.20
Nodes (10): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, container_name, environment, image, ports, restart (+2 more)

### Community 118 - "API database · migration 1 assignment completion"
Cohesion: 0.31
Nodes (8): "Assignment", Assignment_academyId_dueAt_idx, Assignment_athleteId_status_idx, Assignment_coachId_createdAt_idx, "AssignmentCompletion", AssignmentCompletion_assignmentId_status_idx, AssignmentCompletion_assignmentId_userId_key, AssignmentCompletion_userId_status_idx

### Community 119 - "API · offerings controller"
Cohesion: 0.22
Nodes (3): BillingModule, OfferingsController, OfferingView

### Community 122 - "Infra · docker compose (8)"
Cohesion: 0.22
Nodes (9): container_name, depends_on, image, ports, restart, condition, api, depends_on (+1 more)

### Community 123 - "API database · migration 0 init (3)"
Cohesion: 0.25
Nodes (8): "Enrollment", Enrollment_userId_completedAt_idx, Enrollment_userId_programId_key, "Program", Program_slug_key, Program_status_accessTier_publishedAt_idx, "ProgramModule", ProgramModule_programId_sortOrder_idx

### Community 124 - "API database · migration 0 init (4)"
Cohesion: 0.25
Nodes (8): "Lesson", Lesson_moduleId_sortOrder_idx, "LessonProgress", LessonProgress_userId_completedAt_idx, LessonProgress_userId_lessonId_key, "Video", Video_providerId_key, Video_status_idx

### Community 125 - "API database · migration 0 init (5)"
Cohesion: 0.25
Nodes (8): "Price", Price_platform_platformPriceId_key, Price_productId_idx, "Product", Product_sku_key, "Purchase", Purchase_providerPurchaseId_key, Purchase_userId_idx

### Community 127 - "Drill tools · pose d mts"
Cohesion: 0.25
Nodes (7): Figure, FigureInput, Joints, Limb, Point, ResolvedPose, StepInput

### Community 128 - "App · Models + Backend (3)"
Cohesion: 0.32
Nodes (6): RosterEntry, RosterSort, ACTIVITY, BELT, JOINED, NAME

### Community 131 - "Expo app (old) · dependencies (2)"
Cohesion: 0.25
Nodes (8): scripts, android, dev, ios, screens, test, typecheck, web

### Community 132 - "API database · migration 5 admin content"
Cohesion: 0.43
Nodes (6): "ContentTranslation", ContentTranslation_locale_source_key, "Drill", Drill_slug_key, Drill_status_kind_sortOrder_idx, "DrillPose"

### Community 138 - "Expo app (old) · expo apple authentication"
Cohesion: 0.29
Nodes (3): AppleAuthenticationButtonStyle, AppleAuthenticationButtonType, AppleAuthenticationScope

### Community 139 - "Expo app (old) · tsconfig"
Cohesion: 0.29
Nodes (6): compilerOptions, paths, strict, extends, include, expo/tsconfig.base

### Community 140 - "CI · android (4)"
Cohesion: 0.29
Nodes (7): publish, contents, if, name, needs, permissions, runs-on

### Community 141 - "CI · android (5)"
Cohesion: 0.29
Nodes (7): on, pull_request, push, workflow_dispatch, paths, branches, paths

### Community 142 - "API · nest cli"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 145 - "App · Models + Backend (4)"
Cohesion: 0.40
Nodes (4): AssignmentFilter, ALL, COMPLETED, OPEN

### Community 146 - "Expo app (old) · secure store web"
Cohesion: 0.53
Nodes (5): deleteItem(), fallback, getItem(), setItem(), store()

### Community 147 - "CI · android (6)"
Cohesion: 0.33
Nodes (6): name, outputs, runs-on, timeout-minutes, apk, file

### Community 148 - "Infra · docker compose (9)"
Cohesion: 0.53
Nodes (6): build, build, context, dockerfile, build, build

### Community 150 - "Expo app (old) · expo constants"
Cohesion: 0.40
Nodes (4): ExecutionEnvironment, Bare, Standalone, StoreClient

### Community 152 - "API database · migration 0 init (6)"
Cohesion: 0.50
Nodes (4): "Tag", Tag_slug_key, "TechniqueTag", TechniqueTag_tagId_idx

### Community 153 - "API database · migration 0 init (7)"
Cohesion: 0.50
Nodes (4): "TrainingSession", TrainingSession_userId_date_idx, "TrainingSessionEntry", TrainingSessionEntry_sessionId_idx

### Community 160 - "CI · android (7)"
Cohesion: 0.50
Nodes (4): smoke, name, runs-on, timeout-minutes

### Community 162 - "App · Coach Screens"
Cohesion: 0.67
Nodes (3): AssignWhat, PROGRAM, TECHNIQUE

## Knowledge Gaps
- **82 isolated node(s):** `Loading`, `Assign`, `Athlete`, `Classes`, `CoachAssignments` (+77 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1333 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **166 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Public()` connect `API · auth controller` to `API · translations service`, `API · health controller`, `Shared contract · media`, `API · redis throttler storage`, `API · prisma service`, `API · oauth verifier service`, `API · billing controller`, `API · offerings controller`, `API · programs controller`, `API · techniques service`, `API · positions controller`?**
  _High betweenness centrality (0.196) - this node is a cross-community bridge._
- **What connects `Loading`, `Assign`, `Athlete` to the rest of the system?**
  _82 weakly-connected nodes found - possible missing edges._
- **Should `App · Demo Backend` be split into smaller, more focused modules?**
  _Cohesion score 0.07412587412587412 - nodes in this community are weakly interconnected._
- **Why does `Language` connect `App · Strings + Data Test` to `App · App State`, `App · Strings`, `App tests · Server Content Test`, `App · Sign In Screen`, `App · App State + Backend`, `App · Http Backend (2)`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Should `App · App State` be split into smaller, more focused modules?**
  _Cohesion score 0.047619047619047616 - nodes in this community are weakly interconnected._
- **Why does `Strings` connect `App · Strings` to `App · Models + Backend (2)`, `App · App State`, `App · Models`, `App · Strings + Data Test`, `App · English texts`, `App · Spanish texts`, `App · Hebrew texts`, `App · Portuguese texts`, `App · Russian texts`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `API · dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.0453551912568306 - nodes in this community are weakly interconnected._