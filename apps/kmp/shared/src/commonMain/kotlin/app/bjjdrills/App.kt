@file:OptIn(ExperimentalMaterial3Api::class)

package app.bjjdrills

import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import app.bjjdrills.i18n.I18n
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import app.bjjdrills.ui.AppState
import app.bjjdrills.ui.BjjTheme
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Route
import app.bjjdrills.ui.Tab
import app.bjjdrills.ui.screens.AssignScreen
import app.bjjdrills.ui.screens.AthleteScreen
import app.bjjdrills.ui.screens.ClassesScreen
import app.bjjdrills.ui.screens.CoachAssignmentsScreen
import app.bjjdrills.ui.screens.CoachScreen
import app.bjjdrills.ui.screens.CreateAcademyScreen
import app.bjjdrills.ui.screens.LessonScreen
import app.bjjdrills.ui.screens.LibraryScreen
import app.bjjdrills.ui.screens.MeScreen
import app.bjjdrills.ui.screens.PaywallScreen
import app.bjjdrills.ui.screens.PositionScreen
import app.bjjdrills.ui.screens.ProgramScreen
import app.bjjdrills.ui.screens.RegisterScreen
import app.bjjdrills.ui.screens.RosterScreen
import app.bjjdrills.ui.screens.SignInScreen
import app.bjjdrills.ui.screens.TechniqueScreen
import app.bjjdrills.ui.screens.TimetableScreen
import app.bjjdrills.ui.screens.TrainScreen
import app.bjjdrills.ui.screens.PlanPreviewScreen
import app.bjjdrills.ui.screens.PlansScreen
import app.bjjdrills.ui.screens.SavedPlanScreen
import app.bjjdrills.ui.screens.SessionBuilderScreen
import app.bjjdrills.ui.screens.SessionRunnerScreen
import app.bjjdrills.ui.screens.WarmupsScreen

@Composable
fun App(state: AppState) {
    // Reading the language here redraws the whole app when it changes; Hebrew mirrors the layout.
    val language = I18n.language
    BjjTheme {
        CompositionLocalProvider(
            LocalApp provides state,
            LocalLayoutDirection provides if (language.rightToLeft) LayoutDirection.Rtl else LayoutDirection.Ltr,
        ) {
            when {
                state.booting -> Box(Modifier.fillMaxSize().background(Palette.mat), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = Palette.accent)
                }
                state.backend == null -> Scaffold(
                    containerColor = Palette.mat,
                    snackbarHost = { SnackbarHost(state.snackbar) },
                ) { padding -> Box(Modifier.padding(padding)) { SignInScreen() } }
                else -> MainShell(state)
            }
        }
    }
}

@Composable
private fun MainShell(state: AppState) {
    val nav = state.navigator
    val route = nav.stack.lastOrNull()
    val isCoach = state.me?.let { it.isAdmin || it.coachAcademies.isNotEmpty() } == true
    val tabs = Tab.entries.filter { it != Tab.COACH || isCoach }

    Scaffold(
        containerColor = Palette.mat,
        snackbarHost = { SnackbarHost(state.snackbar) },
        topBar = {
            if (route != null) {
                TopAppBar(
                    title = { Text(route.title, fontWeight = FontWeight.SemiBold, fontSize = 17.sp) },
                    navigationIcon = {
                        IconButton(onClick = { nav.back() }) { Text(if (LocalLayoutDirection.current == LayoutDirection.Rtl) "→" else "←", fontSize = 22.sp, color = Palette.text) }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Palette.mat,
                        titleContentColor = Palette.text,
                    ),
                )
            }
        },
        bottomBar = {
            if (route == null) {
                NavigationBar(
                    containerColor = Palette.surface,
                    modifier = Modifier.drawBehind { drawLine(Palette.border, Offset(0f, 0f), Offset(size.width, 0f), 1.dp.toPx()) },
                ) {
                    tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = nav.tab == tab,
                            onClick = { nav.switchTab(tab) },
                            icon = { Text(tab.glyph, fontSize = 18.sp) },
                            label = { Text(tab.label) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Palette.accent,
                                selectedTextColor = Palette.accent,
                                unselectedIconColor = Palette.muted,
                                unselectedTextColor = Palette.muted,
                                indicatorColor = Palette.accentSoft,
                            ),
                        )
                    }
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            when (route) {
                null -> when (nav.tab) {
                    Tab.LIBRARY -> LibraryScreen()
                    Tab.TRAIN -> TrainScreen()
                    Tab.COACH -> CoachScreen()
                    Tab.ME -> MeScreen()
                }
                is Route.Technique -> TechniqueScreen(route.slug)
                is Route.Program -> ProgramScreen(route.slug)
                is Route.Position -> PositionScreen(route.id)
                is Route.Lesson -> LessonScreen(route.programSlug, route.lessonId)
                Route.Paywall -> PaywallScreen()
                Route.CreateAcademy -> CreateAcademyScreen()
                is Route.Roster -> RosterScreen(route.academyId)
                is Route.Athlete -> AthleteScreen(route.academyId, route.athleteId)
                is Route.CoachAssignments -> CoachAssignmentsScreen(route.academyId)
                is Route.Assign -> AssignScreen(route.academyId, route.athleteId)
                is Route.Classes -> ClassesScreen(route.academyId)
                is Route.Register -> RegisterScreen(route.academyId, route.classId)
                is Route.TimetableRoute -> TimetableScreen(route.academyId)
                is Route.SessionBuilder -> SessionBuilderScreen(route.positionSlug)
                is Route.PlanPreview -> PlanPreviewScreen(route.plan)
                is Route.SessionRunner -> SessionRunnerScreen(route.plan, route.sessionIndex)
                Route.Plans -> PlansScreen()
                is Route.SavedPlan -> SavedPlanScreen(route.id)
                is Route.Warmups -> WarmupsScreen(route.positionSlug)
            }
        }
    }
}
