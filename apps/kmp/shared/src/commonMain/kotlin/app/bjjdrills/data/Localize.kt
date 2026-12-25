package app.bjjdrills.data

import app.bjjdrills.i18n.localized

/*
 * The server sends content in English. These put it in the app's language, using the
 * translations the admin site manages (downloaded at sign-in) and the ones built into the app.
 * Text with no translation stays as the server sent it.
 */

private fun Named.translated() = copy(name = name.localized())

internal fun TechniqueListItem.translated() = copy(name = name.localized(), position = position?.translated())

internal fun TechniqueDetail.translated() = copy(
    name = name.localized(),
    position = position?.translated(),
    summary = summary?.localized(),
    keyDetails = keyDetails.map { it.localized() },
    commonMistakes = commonMistakes.map { it.localized() },
    related = related.map { it.copy(technique = it.technique.copy(name = it.technique.name.localized())) },
)

internal fun ProgramListItem.translated() = copy(title = title.localized(), subtitle = subtitle?.localized())

internal fun ProgramDetail.translated() = copy(
    title = title.localized(),
    subtitle = subtitle?.localized(),
    description = description?.localized(),
    modules = modules.map { m ->
        m.copy(
            title = m.title.localized(),
            summary = m.summary?.localized(),
            lessons = m.lessons.map { l ->
                l.copy(
                    title = l.title.localized(),
                    notes = l.notes?.localized(),
                    technique = l.technique?.let { it.copy(name = it.name.localized()) },
                )
            },
        )
    },
)

internal fun TrainingDrillItem.translated() = copy(
    name = name.localized(),
    summary = summary?.localized(),
    cues = cues.map { it.localized() },
)

/** Titles and notes are English from the server; positional-sparring notes are position names. */
internal fun Plan.translated() = copy(
    title = title.localized(),
    position = position?.let { it.copy(name = it.name.localized()) },
    sessions = sessions.map { s ->
        s.copy(blocks = s.blocks.map { b -> b.copy(title = b.title.localized(), note = b.note?.localized()) })
    },
)
