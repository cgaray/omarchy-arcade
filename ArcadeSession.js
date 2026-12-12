.pragma library

.import "Library.js" as Library

// The application layer both QML surfaces talk to. Views render what this
// file returns and never import Library.js themselves -- one seam, tested
// here, instead of view-model knowledge spread across two object trees.

// Scanner output arrives as tagged NDJSON; views feed lines into a builder
// and read the finished library off finish(), never holding the stream.
function createScanBuilder() {
  return Library.createScanBuilder()
}

function rebuild(games, query, system, libraryLimit, continueLimit, savedOnly, sortMode) {
  var all = games || []
  var saved = all.filter(Library.canResume)
  var list = savedOnly ? saved : all
  var systems = Library.systemsOf(list)
  var wanted = systemIndex(systems, system) ? system : ""
  var search = String(query || "").trim()
  var rows = Library.filterGames(list, search, wanted)

  // Panel search keeps relevance. The grid always honors its selected sort.
  if (sortMode || !search) {
    var date = { added: "addedAt", save: "resumeAt", played: "lastPlayed" }[sortMode]
    rows.sort(function (a, b) {
      if (!sortMode) {
        var ka = Library.systemKey(a)
        var kb = Library.systemKey(b)
        if (ka !== kb) return ka < kb ? -1 : 1
      }
      if (date && b[date] !== a[date]) return b[date] - a[date]
      var ta = a.title.toLowerCase()
      var tb = b.title.toLowerCase()
      return ta < tb ? -1 : (ta > tb ? 1 : 0)
    })
  }

  // A shorter view must be the same prefix as the full ordering.
  return {
    systemFilter: wanted,
    continueRows: (!search && continueLimit > 0) ? Library.resumableIn(saved, wanted, continueLimit) : [],
    libraryRows: rows.slice(0, libraryLimit),
    totalMatches: rows.length,
    systems: systems,
    resumableTotal: saved.length
  }
}

function launchRequest(game, resume, launcherPath, slot) {
  if (!game) return []
  var args = [launcherPath, "--core", game.core, "--rom", game.rom]
  // An explicitly chosen slot wins even over "start fresh" -- picking a
  // state from the inspector IS the resume gesture. Otherwise the old
  // contract holds: resume the newest state when asked, fresh when not.
  var useSlot = slot || (resume && game.resumeSlot) || ""
  if (useSlot) args.push("--slot", useSlot)
  return args
}

// Index of the active system in the filter row, All being 0.
function systemIndex(systems, system) {
  if (!system) return 0
  for (var i = 0; i < systems.length; i++)
    if (systems[i].system === system) return i + 1
  return 0
}

// The system `slot` steps along the filter row, All included: slot 0 is All,
// slot n is systems[n-1], and anything past the end is not a jump at all.
function systemAtSlot(systems, slot) {
  if (!slot) return ""
  return systems[slot - 1] ? systems[slot - 1].system : null
}

// Where cycling lands after delta steps around the filter row, All included.
// A single-system (or empty) library has nowhere to cycle, so the current
// filter comes back unchanged.
function nextSystem(systems, current, delta) {
  var count = systems.length + 1
  if (count <= 1) return current
  var at = (systemIndex(systems, current) + delta + count) % count
  return at === 0 ? "" : systems[at - 1].system
}

function fingerprintChanged(previous, next) {
  var current = String(next || "").trim()
  return current.length > 0 && String(previous || "") !== "" && current !== String(previous)
}

// Display formatting, routed through this seam so views keep a single import.
function formatAgo(epochSeconds, nowSeconds) {
  return Library.formatAgo(epochSeconds, nowSeconds)
}

function systemAndCore(game) {
  return Library.systemAndCore(game)
}

function playSummary(game, nowSeconds) {
  return Library.playSummary(game, nowSeconds)
}

function choosableExtensions(extensions) {
  return Library.choosableExtensions(extensions)
}

function undecidedExtensions(extensions) {
  return Library.undecidedExtensions(extensions)
}

function highlightTitle(raw, query, accent) {
  return Library.highlightTitle(raw, query, accent)
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    createScanBuilder: createScanBuilder,
    rebuild: rebuild,
    launchRequest: launchRequest,
    systemIndex: systemIndex,
    systemAtSlot: systemAtSlot,
    nextSystem: nextSystem,
    fingerprintChanged: fingerprintChanged,
    formatAgo: formatAgo,
    systemAndCore: systemAndCore,
    playSummary: playSummary,
    choosableExtensions: choosableExtensions,
    undecidedExtensions: undecidedExtensions,
    highlightTitle: highlightTitle
  }
}
