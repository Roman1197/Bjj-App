package app.bjjdrills.i18n

import app.bjjdrills.data.DrillCategory
import app.bjjdrills.data.PlanGoal
import app.bjjdrills.data.PlanPhase

/**
 * Text for the session builder, the session timer and the exercise library. Kept apart from
 * [Strings] so the feature reads as one piece; same rules: every language implements every
 * line, so a missing translation is a compile error.
 */
abstract class TrainingStrings {
    abstract val routeBuilder: String
    abstract val routePreview: String
    abstract val routeRunner: String
    abstract val routePlans: String
    abstract val routeWarmups: String

    abstract val buildTitle: String
    abstract val buildBody: String
    abstract val buildButton: String
    abstract val myPlans: String
    abstract val exerciseLibrary: String
    abstract val goalLabel: String
    abstract val positionLabel: String
    abstract val lengthLabel: String
    abstract val withLabel: String
    abstract val solo: String
    abstract val partner: String
    abstract val rulesetLabel: String
    abstract val cycleLabel: String
    abstract fun cycleOption(weeks: Int, perWeek: Int): String
    abstract val singleSession: String
    abstract val generate: String
    abstract val generating: String
    abstract val pickPosition: String
    abstract fun goal(goal: PlanGoal): String
    abstract fun phase(phase: PlanPhase): String
    abstract fun category(category: DrillCategory): String
    abstract val allCategories: String

    abstract fun minutesLong(n: Int): String
    abstract fun duration(seconds: Int): String
    abstract fun roundsOf(rounds: Int, work: String, rest: String?): String
    abstract val perSide: String
    abstract fun lockedInPlan(n: Int): String
    abstract val unlockAll: String
    abstract val start: String
    abstract val regenerate: String
    abstract val save: String
    abstract val saved: String
    abstract val proToSave: String
    abstract val proForCycles: String
    abstract fun weekDay(week: Int, day: Int): String
    abstract fun sessionsDone(done: Int, total: Int): String
    abstract val noPlansTitle: String
    abstract val noPlansBody: String
    abstract val deletePlanTitle: String
    abstract val deletePlanBody: String
    abstract val sessionDone: String

    abstract val work: String
    abstract val rest: String
    abstract val left: String
    abstract val right: String
    abstract fun roundOf(n: Int, total: Int): String
    abstract fun blockOf(n: Int, total: Int): String
    abstract val pause: String
    abstract val resume: String
    abstract val skip: String
    abstract val previous: String
    abstract val upNext: String
    abstract val lockedSkipped: String
    abstract val finishTitle: String
    abstract val finishBody: String
    abstract val finishAndLog: String
    abstract val sessionLogged: String
    abstract val keepPhoneAwake: String
    abstract val viewTechnique: String
    abstract val startTimer: String
    abstract val warmUpHere: String
    abstract val drillsForTechnique: String
    abstract val positionDrills: String
    abstract val startingPosition: String
    abstract fun techniqueCount(n: Int): String
}

private object TrainingEn : TrainingStrings() {
    private fun pl(n: Int, one: String, other: String) = if (n == 1) one else other
    override val routeBuilder = "Build a session"
    override val routePreview = "Your session"
    override val routeRunner = "Session"
    override val routePlans = "My plans"
    override val routeWarmups = "Warm-ups and drills"
    override val buildTitle = "Build a session"
    override val buildBody = "Pick a position or a goal and how long you have. You get a warm-up, techniques for your belt and positional sparring, timed."
    override val buildButton = "Build a session"
    override val myPlans = "My plans"
    override val exerciseLibrary = "Warm-ups and drills"
    override val goalLabel = "Focus"
    override val positionLabel = "Position"
    override val lengthLabel = "How long"
    override val withLabel = "Training"
    override val solo = "Solo"
    override val partner = "With a partner"
    override val rulesetLabel = "Gi or no-gi"
    override val cycleLabel = "Plan"
    override fun cycleOption(weeks: Int, perWeek: Int) = "$weeks weeks, $perWeek a week"
    override val singleSession = "One session"
    override val generate = "Build it"
    override val generating = "Building…"
    override val pickPosition = "Pick a position first."
    override fun goal(goal: PlanGoal) = when (goal) {
        PlanGoal.POSITION -> "A position"
        PlanGoal.GENERAL -> "All-round"
        PlanGoal.ESCAPES -> "Escapes"
        PlanGoal.SUBMISSIONS -> "Submissions"
        PlanGoal.TAKEDOWN_DEFENSE -> "Takedown defense"
        PlanGoal.COMPETITION_PREP -> "Competition prep"
    }
    override fun phase(phase: PlanPhase) = when (phase) {
        PlanPhase.WARMUP -> "Warm-up"
        PlanPhase.TECHNIQUE -> "Technique"
        PlanPhase.SITUATIONAL -> "Positional sparring"
        PlanPhase.COOLDOWN -> "Cooldown"
    }
    override fun category(category: DrillCategory) = when (category) {
        DrillCategory.WARMUP -> "Warm-ups"
        DrillCategory.MOBILITY -> "Mobility"
        DrillCategory.SOLO_MOVEMENT -> "Solo drills"
        DrillCategory.PARTNER_DRILL -> "Partner drills"
        DrillCategory.SITUATIONAL -> "Sparring rounds"
        DrillCategory.COOLDOWN -> "Cooldown"
    }
    override val allCategories = "All"
    override fun minutesLong(n: Int) = "$n min"
    override fun duration(seconds: Int) = if (seconds < 60) "${seconds}s" else if (seconds % 60 == 0) "${seconds / 60} min" else "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    override fun roundsOf(rounds: Int, work: String, rest: String?) = "$rounds × $work" + (rest?.let { ", $it rest" } ?: "")
    override val perSide = "each side"
    override fun lockedInPlan(n: Int) = "$n ${pl(n, "technique", "techniques")} in this session ${pl(n, "is", "are")} Pro."
    override val unlockAll = "Unlock with Pro"
    override val start = "Start"
    override val regenerate = "Shuffle"
    override val save = "Save plan"
    override val saved = "Saved to My plans."
    override val proToSave = "Saving plans is part of Pro."
    override val proForCycles = "Multi-week plans and competition prep are part of Pro."
    override fun weekDay(week: Int, day: Int) = "Week $week · Day $day"
    override fun sessionsDone(done: Int, total: Int) = "$done of $total done"
    override val noPlansTitle = "No saved plans yet"
    override val noPlansBody = "Build a session or a multi-week plan and save it to train from it again."
    override val deletePlanTitle = "Delete this plan?"
    override val deletePlanBody = "The sessions you logged from it stay in your training log."
    override val sessionDone = "Done"
    override val work = "Work"
    override val rest = "Rest"
    override val left = "Left side"
    override val right = "Right side"
    override fun roundOf(n: Int, total: Int) = "Round $n of $total"
    override fun blockOf(n: Int, total: Int) = "$n / $total"
    override val pause = "Pause"
    override val resume = "Resume"
    override val skip = "Skip"
    override val previous = "Back"
    override val upNext = "Up next"
    override val lockedSkipped = "Pro technique: skipped. Unlock it to drill it here."
    override val finishTitle = "Session done"
    override val finishBody = "Log it to keep your streak going."
    override val finishAndLog = "Log this session"
    override val sessionLogged = "Logged. Nice work."
    override val keepPhoneAwake = "Tip: keep the screen on while the timer runs."
    override val viewTechnique = "How to do it"
    override val startTimer = "Start timer"
    override val warmUpHere = "Build a session from here"
    override val drillsForTechnique = "Warm-ups and drills for this"
    override val positionDrills = "Warm-ups and drills for this position"
    override val startingPosition = "Starting position"
    override fun techniqueCount(n: Int) = "$n ${pl(n, "technique", "techniques")}"
}

private object TrainingPt : TrainingStrings() {
    private fun pl(n: Int, one: String, other: String) = if (n == 1) one else other
    override val routeBuilder = "Montar treino"
    override val routePreview = "Seu treino"
    override val routeRunner = "Treino"
    override val routePlans = "Meus planos"
    override val routeWarmups = "Aquecimentos e drills"
    override val buildTitle = "Montar um treino"
    override val buildBody = "Escolha uma posição ou um objetivo e quanto tempo você tem. Você recebe aquecimento, técnicas da sua faixa e sparring posicional, cronometrados."
    override val buildButton = "Montar treino"
    override val myPlans = "Meus planos"
    override val exerciseLibrary = "Aquecimentos e drills"
    override val goalLabel = "Foco"
    override val positionLabel = "Posição"
    override val lengthLabel = "Duração"
    override val withLabel = "Treino"
    override val solo = "Sozinho"
    override val partner = "Com parceiro"
    override val rulesetLabel = "Gi ou no-gi"
    override val cycleLabel = "Plano"
    override fun cycleOption(weeks: Int, perWeek: Int) = "$weeks semanas, $perWeek por semana"
    override val singleSession = "Um treino"
    override val generate = "Montar"
    override val generating = "Montando…"
    override val pickPosition = "Escolha uma posição primeiro."
    override fun goal(goal: PlanGoal) = when (goal) {
        PlanGoal.POSITION -> "Uma posição"
        PlanGoal.GENERAL -> "Geral"
        PlanGoal.ESCAPES -> "Saídas"
        PlanGoal.SUBMISSIONS -> "Finalizações"
        PlanGoal.TAKEDOWN_DEFENSE -> "Defesa de quedas"
        PlanGoal.COMPETITION_PREP -> "Preparação para campeonato"
    }
    override fun phase(phase: PlanPhase) = when (phase) {
        PlanPhase.WARMUP -> "Aquecimento"
        PlanPhase.TECHNIQUE -> "Técnica"
        PlanPhase.SITUATIONAL -> "Sparring posicional"
        PlanPhase.COOLDOWN -> "Volta à calma"
    }
    override fun category(category: DrillCategory) = when (category) {
        DrillCategory.WARMUP -> "Aquecimentos"
        DrillCategory.MOBILITY -> "Mobilidade"
        DrillCategory.SOLO_MOVEMENT -> "Drills sozinho"
        DrillCategory.PARTNER_DRILL -> "Drills em dupla"
        DrillCategory.SITUATIONAL -> "Rounds posicionais"
        DrillCategory.COOLDOWN -> "Volta à calma"
    }
    override val allCategories = "Todos"
    override fun minutesLong(n: Int) = "$n min"
    override fun duration(seconds: Int) = if (seconds < 60) "${seconds}s" else if (seconds % 60 == 0) "${seconds / 60} min" else "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    override fun roundsOf(rounds: Int, work: String, rest: String?) = "$rounds × $work" + (rest?.let { ", $it de descanso" } ?: "")
    override val perSide = "cada lado"
    override fun lockedInPlan(n: Int) = "$n ${pl(n, "técnica", "técnicas")} deste treino ${pl(n, "é", "são")} Pro."
    override val unlockAll = "Desbloquear com Pro"
    override val start = "Começar"
    override val regenerate = "Embaralhar"
    override val save = "Salvar plano"
    override val saved = "Salvo em Meus planos."
    override val proToSave = "Salvar planos faz parte do Pro."
    override val proForCycles = "Planos de várias semanas e preparação para campeonato fazem parte do Pro."
    override fun weekDay(week: Int, day: Int) = "Semana $week · Dia $day"
    override fun sessionsDone(done: Int, total: Int) = "$done de $total feitos"
    override val noPlansTitle = "Nenhum plano salvo ainda"
    override val noPlansBody = "Monte um treino ou um plano de várias semanas e salve para treinar de novo."
    override val deletePlanTitle = "Apagar este plano?"
    override val deletePlanBody = "Os treinos que você registrou continuam no seu histórico."
    override val sessionDone = "Feito"
    override val work = "Trabalho"
    override val rest = "Descanso"
    override val left = "Lado esquerdo"
    override val right = "Lado direito"
    override fun roundOf(n: Int, total: Int) = "Round $n de $total"
    override fun blockOf(n: Int, total: Int) = "$n / $total"
    override val pause = "Pausar"
    override val resume = "Continuar"
    override val skip = "Pular"
    override val previous = "Voltar"
    override val upNext = "A seguir"
    override val lockedSkipped = "Técnica Pro: pulada. Desbloqueie para treiná-la aqui."
    override val finishTitle = "Treino concluído"
    override val finishBody = "Registre para manter sua sequência."
    override val finishAndLog = "Registrar treino"
    override val sessionLogged = "Registrado. Bom treino."
    override val keepPhoneAwake = "Dica: mantenha a tela ligada enquanto o cronômetro corre."
    override val viewTechnique = "Como fazer"
    override val startTimer = "Iniciar cronômetro"
    override val warmUpHere = "Montar treino a partir daqui"
    override val drillsForTechnique = "Aquecimentos e drills para esta técnica"
    override val positionDrills = "Aquecimentos e drills desta posição"
    override val startingPosition = "Posição inicial"
    override fun techniqueCount(n: Int) = if (n == 1) "1 técnica" else "$n técnicas"
}

private object TrainingEs : TrainingStrings() {
    private fun pl(n: Int, one: String, other: String) = if (n == 1) one else other
    override val routeBuilder = "Armar sesión"
    override val routePreview = "Tu sesión"
    override val routeRunner = "Sesión"
    override val routePlans = "Mis planes"
    override val routeWarmups = "Calentamientos y drills"
    override val buildTitle = "Armar una sesión"
    override val buildBody = "Elige una posición o un objetivo y cuánto tiempo tienes. Recibes calentamiento, técnicas de tu cinturón y sparring posicional, cronometrados."
    override val buildButton = "Armar sesión"
    override val myPlans = "Mis planes"
    override val exerciseLibrary = "Calentamientos y drills"
    override val goalLabel = "Enfoque"
    override val positionLabel = "Posición"
    override val lengthLabel = "Duración"
    override val withLabel = "Entrenamiento"
    override val solo = "Solo"
    override val partner = "Con compañero"
    override val rulesetLabel = "Gi o no-gi"
    override val cycleLabel = "Plan"
    override fun cycleOption(weeks: Int, perWeek: Int) = "$weeks semanas, $perWeek por semana"
    override val singleSession = "Una sesión"
    override val generate = "Armar"
    override val generating = "Armando…"
    override val pickPosition = "Elige una posición primero."
    override fun goal(goal: PlanGoal) = when (goal) {
        PlanGoal.POSITION -> "Una posición"
        PlanGoal.GENERAL -> "General"
        PlanGoal.ESCAPES -> "Escapes"
        PlanGoal.SUBMISSIONS -> "Sumisiones"
        PlanGoal.TAKEDOWN_DEFENSE -> "Defensa de derribos"
        PlanGoal.COMPETITION_PREP -> "Preparación para competir"
    }
    override fun phase(phase: PlanPhase) = when (phase) {
        PlanPhase.WARMUP -> "Calentamiento"
        PlanPhase.TECHNIQUE -> "Técnica"
        PlanPhase.SITUATIONAL -> "Sparring posicional"
        PlanPhase.COOLDOWN -> "Vuelta a la calma"
    }
    override fun category(category: DrillCategory) = when (category) {
        DrillCategory.WARMUP -> "Calentamientos"
        DrillCategory.MOBILITY -> "Movilidad"
        DrillCategory.SOLO_MOVEMENT -> "Drills en solitario"
        DrillCategory.PARTNER_DRILL -> "Drills en pareja"
        DrillCategory.SITUATIONAL -> "Rounds posicionales"
        DrillCategory.COOLDOWN -> "Vuelta a la calma"
    }
    override val allCategories = "Todos"
    override fun minutesLong(n: Int) = "$n min"
    override fun duration(seconds: Int) = if (seconds < 60) "${seconds}s" else if (seconds % 60 == 0) "${seconds / 60} min" else "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    override fun roundsOf(rounds: Int, work: String, rest: String?) = "$rounds × $work" + (rest?.let { ", $it de descanso" } ?: "")
    override val perSide = "cada lado"
    override fun lockedInPlan(n: Int) = "$n ${pl(n, "técnica", "técnicas")} de esta sesión ${pl(n, "es", "son")} Pro."
    override val unlockAll = "Desbloquear con Pro"
    override val start = "Empezar"
    override val regenerate = "Mezclar"
    override val save = "Guardar plan"
    override val saved = "Guardado en Mis planes."
    override val proToSave = "Guardar planes es parte de Pro."
    override val proForCycles = "Los planes de varias semanas y la preparación para competir son parte de Pro."
    override fun weekDay(week: Int, day: Int) = "Semana $week · Día $day"
    override fun sessionsDone(done: Int, total: Int) = "$done de $total hechas"
    override val noPlansTitle = "Aún no hay planes guardados"
    override val noPlansBody = "Arma una sesión o un plan de varias semanas y guárdalo para volver a entrenarlo."
    override val deletePlanTitle = "¿Borrar este plan?"
    override val deletePlanBody = "Las sesiones que registraste siguen en tu historial."
    override val sessionDone = "Hecha"
    override val work = "Trabajo"
    override val rest = "Descanso"
    override val left = "Lado izquierdo"
    override val right = "Lado derecho"
    override fun roundOf(n: Int, total: Int) = "Round $n de $total"
    override fun blockOf(n: Int, total: Int) = "$n / $total"
    override val pause = "Pausa"
    override val resume = "Seguir"
    override val skip = "Saltar"
    override val previous = "Atrás"
    override val upNext = "A continuación"
    override val lockedSkipped = "Técnica Pro: saltada. Desbloquéala para practicarla aquí."
    override val finishTitle = "Sesión terminada"
    override val finishBody = "Regístrala para mantener tu racha."
    override val finishAndLog = "Registrar sesión"
    override val sessionLogged = "Registrada. Buen trabajo."
    override val keepPhoneAwake = "Consejo: deja la pantalla encendida mientras corre el temporizador."
    override val viewTechnique = "Cómo hacerla"
    override val startTimer = "Iniciar temporizador"
    override val warmUpHere = "Armar sesión desde aquí"
    override val drillsForTechnique = "Calentamientos y drills para esta técnica"
    override val positionDrills = "Calentamientos y drills de esta posición"
    override val startingPosition = "Posición inicial"
    override fun techniqueCount(n: Int) = if (n == 1) "1 técnica" else "$n técnicas"
}

private object TrainingRu : TrainingStrings() {
    /** 1 раунд, 2 раунда, 5 раундов. */
    private fun pl(n: Int, one: String, few: String, many: String): String {
        val m10 = n % 10
        val m100 = n % 100
        return when {
            m10 == 1 && m100 != 11 -> one
            m10 in 2..4 && m100 !in 12..14 -> few
            else -> many
        }
    }
    override val routeBuilder = "Собрать тренировку"
    override val routePreview = "Ваша тренировка"
    override val routeRunner = "Тренировка"
    override val routePlans = "Мои планы"
    override val routeWarmups = "Разминки и дриллы"
    override val buildTitle = "Собрать тренировку"
    override val buildBody = "Выберите позицию или цель и сколько у вас времени. Получите разминку, техники для вашего пояса и позиционный спарринг с таймером."
    override val buildButton = "Собрать тренировку"
    override val myPlans = "Мои планы"
    override val exerciseLibrary = "Разминки и дриллы"
    override val goalLabel = "Фокус"
    override val positionLabel = "Позиция"
    override val lengthLabel = "Длительность"
    override val withLabel = "Формат"
    override val solo = "Один"
    override val partner = "С партнёром"
    override val rulesetLabel = "Ги или но-ги"
    override val cycleLabel = "План"
    override fun cycleOption(weeks: Int, perWeek: Int) = "$weeks ${pl(weeks, "неделя", "недели", "недель")}, $perWeek в неделю"
    override val singleSession = "Одна тренировка"
    override val generate = "Собрать"
    override val generating = "Собираем…"
    override val pickPosition = "Сначала выберите позицию."
    override fun goal(goal: PlanGoal) = when (goal) {
        PlanGoal.POSITION -> "Позиция"
        PlanGoal.GENERAL -> "Всё понемногу"
        PlanGoal.ESCAPES -> "Выходы"
        PlanGoal.SUBMISSIONS -> "Болевые и удушающие"
        PlanGoal.TAKEDOWN_DEFENSE -> "Защита от бросков"
        PlanGoal.COMPETITION_PREP -> "Подготовка к соревнованиям"
    }
    override fun phase(phase: PlanPhase) = when (phase) {
        PlanPhase.WARMUP -> "Разминка"
        PlanPhase.TECHNIQUE -> "Техника"
        PlanPhase.SITUATIONAL -> "Позиционный спарринг"
        PlanPhase.COOLDOWN -> "Заминка"
    }
    override fun category(category: DrillCategory) = when (category) {
        DrillCategory.WARMUP -> "Разминки"
        DrillCategory.MOBILITY -> "Мобильность"
        DrillCategory.SOLO_MOVEMENT -> "Дриллы в одиночку"
        DrillCategory.PARTNER_DRILL -> "Дриллы с партнёром"
        DrillCategory.SITUATIONAL -> "Позиционные раунды"
        DrillCategory.COOLDOWN -> "Заминка"
    }
    override val allCategories = "Все"
    override fun minutesLong(n: Int) = "$n мин"
    override fun duration(seconds: Int) = if (seconds < 60) "$seconds с" else if (seconds % 60 == 0) "${seconds / 60} мин" else "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    override fun roundsOf(rounds: Int, work: String, rest: String?) = "$rounds × $work" + (rest?.let { ", отдых $it" } ?: "")
    override val perSide = "на каждую сторону"
    override fun lockedInPlan(n: Int) = "$n ${pl(n, "техника", "техники", "техник")} в этой тренировке — Pro."
    override val unlockAll = "Открыть с Pro"
    override val start = "Начать"
    override val regenerate = "Перемешать"
    override val save = "Сохранить план"
    override val saved = "Сохранено в «Мои планы»."
    override val proToSave = "Сохранение планов входит в Pro."
    override val proForCycles = "Многонедельные планы и подготовка к соревнованиям входят в Pro."
    override fun weekDay(week: Int, day: Int) = "Неделя $week · День $day"
    override fun sessionsDone(done: Int, total: Int) = "Выполнено $done из $total"
    override val noPlansTitle = "Сохранённых планов пока нет"
    override val noPlansBody = "Соберите тренировку или план на несколько недель и сохраните, чтобы возвращаться к нему."
    override val deletePlanTitle = "Удалить этот план?"
    override val deletePlanBody = "Записанные тренировки останутся в дневнике."
    override val sessionDone = "Готово"
    override val work = "Работа"
    override val rest = "Отдых"
    override val left = "Левая сторона"
    override val right = "Правая сторона"
    override fun roundOf(n: Int, total: Int) = "Раунд $n из $total"
    override fun blockOf(n: Int, total: Int) = "$n / $total"
    override val pause = "Пауза"
    override val resume = "Продолжить"
    override val skip = "Пропустить"
    override val previous = "Назад"
    override val upNext = "Дальше"
    override val lockedSkipped = "Техника Pro пропущена. Откройте её, чтобы отрабатывать здесь."
    override val finishTitle = "Тренировка окончена"
    override val finishBody = "Запишите её, чтобы не прервать серию."
    override val finishAndLog = "Записать тренировку"
    override val sessionLogged = "Записано. Отличная работа."
    override val keepPhoneAwake = "Совет: не выключайте экран, пока идёт таймер."
    override val viewTechnique = "Как выполнять"
    override val startTimer = "Запустить таймер"
    override val warmUpHere = "Собрать тренировку отсюда"
    override val drillsForTechnique = "Разминки и дриллы для этой техники"
    override val positionDrills = "Разминки и дриллы для этой позиции"
    override val startingPosition = "Исходная позиция"
    override fun techniqueCount(n: Int) = "$n ${pl(n, "техника", "техники", "техник")}"
}

private object TrainingHe : TrainingStrings() {
    override val routeBuilder = "בניית אימון"
    override val routePreview = "האימון שלך"
    override val routeRunner = "אימון"
    override val routePlans = "התוכניות שלי"
    override val routeWarmups = "חימומים ותרגילים"
    override val buildTitle = "בניית אימון"
    override val buildBody = "בחרו עמדה או מטרה וכמה זמן יש לכם. תקבלו חימום, טכניקות לחגורה שלכם וספארינג מצבי, עם טיימר."
    override val buildButton = "בניית אימון"
    override val myPlans = "התוכניות שלי"
    override val exerciseLibrary = "חימומים ותרגילים"
    override val goalLabel = "מיקוד"
    override val positionLabel = "עמדה"
    override val lengthLabel = "משך"
    override val withLabel = "אימון"
    override val solo = "לבד"
    override val partner = "עם שותף"
    override val rulesetLabel = "גי או נו-גי"
    override val cycleLabel = "תוכנית"
    override fun cycleOption(weeks: Int, perWeek: Int) = "$weeks שבועות, $perWeek בשבוע"
    override val singleSession = "אימון אחד"
    override val generate = "לבנות"
    override val generating = "בונים…"
    override val pickPosition = "בחרו קודם עמדה."
    override fun goal(goal: PlanGoal) = when (goal) {
        PlanGoal.POSITION -> "עמדה"
        PlanGoal.GENERAL -> "כללי"
        PlanGoal.ESCAPES -> "בריחות"
        PlanGoal.SUBMISSIONS -> "הכנעות"
        PlanGoal.TAKEDOWN_DEFENSE -> "הגנה מהפלות"
        PlanGoal.COMPETITION_PREP -> "הכנה לתחרות"
    }
    override fun phase(phase: PlanPhase) = when (phase) {
        PlanPhase.WARMUP -> "חימום"
        PlanPhase.TECHNIQUE -> "טכניקה"
        PlanPhase.SITUATIONAL -> "ספארינג מצבי"
        PlanPhase.COOLDOWN -> "שחרור"
    }
    override fun category(category: DrillCategory) = when (category) {
        DrillCategory.WARMUP -> "חימומים"
        DrillCategory.MOBILITY -> "מוביליטי"
        DrillCategory.SOLO_MOVEMENT -> "תרגילים לבד"
        DrillCategory.PARTNER_DRILL -> "תרגילים בזוגות"
        DrillCategory.SITUATIONAL -> "סבבים מצביים"
        DrillCategory.COOLDOWN -> "שחרור"
    }
    override val allCategories = "הכול"
    override fun minutesLong(n: Int) = "$n דק׳"
    override fun duration(seconds: Int) = if (seconds < 60) "$seconds שנ׳" else if (seconds % 60 == 0) "${seconds / 60} דק׳" else "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    override fun roundsOf(rounds: Int, work: String, rest: String?) = "$rounds × $work" + (rest?.let { ", $it מנוחה" } ?: "")
    override val perSide = "לכל צד"
    override fun lockedInPlan(n: Int) = if (n == 1) "טכניקה אחת באימון הזה היא Pro." else "$n טכניקות באימון הזה הן Pro."
    override val unlockAll = "לפתוח עם Pro"
    override val start = "להתחיל"
    override val regenerate = "לערבב"
    override val save = "לשמור תוכנית"
    override val saved = "נשמר ב״התוכניות שלי״."
    override val proToSave = "שמירת תוכניות היא חלק מ-Pro."
    override val proForCycles = "תוכניות של כמה שבועות והכנה לתחרות הן חלק מ-Pro."
    override fun weekDay(week: Int, day: Int) = "שבוע $week · יום $day"
    override fun sessionsDone(done: Int, total: Int) = "$done מתוך $total בוצעו"
    override val noPlansTitle = "עדיין אין תוכניות שמורות"
    override val noPlansBody = "בנו אימון או תוכנית של כמה שבועות ושמרו אותה כדי לחזור אליה."
    override val deletePlanTitle = "למחוק את התוכנית?"
    override val deletePlanBody = "האימונים שרשמתם ממנה יישארו ביומן."
    override val sessionDone = "בוצע"
    override val work = "עבודה"
    override val rest = "מנוחה"
    override val left = "צד שמאל"
    override val right = "צד ימין"
    override fun roundOf(n: Int, total: Int) = "סבב $n מתוך $total"
    override fun blockOf(n: Int, total: Int) = "$n / $total"
    override val pause = "השהיה"
    override val resume = "להמשיך"
    override val skip = "לדלג"
    override val previous = "אחורה"
    override val upNext = "הבא בתור"
    override val lockedSkipped = "טכניקת Pro: דילגנו. פתחו אותה כדי לתרגל אותה כאן."
    override val finishTitle = "האימון הסתיים"
    override val finishBody = "רשמו אותו כדי לשמור על הרצף."
    override val finishAndLog = "לרשום את האימון"
    override val sessionLogged = "נרשם. עבודה טובה."
    override val keepPhoneAwake = "טיפ: השאירו את המסך דולק בזמן שהטיימר רץ."
    override val viewTechnique = "איך עושים"
    override val startTimer = "להפעיל טיימר"
    override val warmUpHere = "לבנות אימון מכאן"
    override val drillsForTechnique = "חימומים ותרגילים לטכניקה הזו"
    override val positionDrills = "חימומים ותרגילים לעמדה הזו"
    override val startingPosition = "עמדת פתיחה"
    override fun techniqueCount(n: Int) = if (n == 1) "טכניקה אחת" else "$n טכניקות"
}

/** The current language's training text: `T.buildTitle`. */
val T: TrainingStrings
    get() = when (I18n.language) {
        Language.ENGLISH -> TrainingEn
        Language.PORTUGUESE -> TrainingPt
        Language.SPANISH -> TrainingEs
        Language.RUSSIAN -> TrainingRu
        Language.HEBREW -> TrainingHe
    }

/** Every language's table, for tests. */
val allTrainingStrings: Map<Language, TrainingStrings>
    get() = mapOf(
        Language.ENGLISH to TrainingEn,
        Language.PORTUGUESE to TrainingPt,
        Language.SPANISH to TrainingEs,
        Language.RUSSIAN to TrainingRu,
        Language.HEBREW to TrainingHe,
    )
