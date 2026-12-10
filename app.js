// City aliases matching jobfeed/feed.py
const CITY_ALIASES = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "navi mumbai": "Mumbai",
};

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "ref",
]);

const DATA_URL = "./data/jobs.json";

const state = {
  fresherJobs: [],
  selectedCity: "",
  searchQuery: "",
};

const elements = {
  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  cityFilter: document.getElementById("city-filter"),
  filtersForm: document.getElementById("filters-form"),
  resultsToolbar: document.getElementById("results-toolbar"),
  resultsSummary: document.getElementById("results-summary"),
  clearFiltersBtn: document.getElementById("clear-filters-btn"),
  loadingState: document.getElementById("loading-state"),
  errorState: document.getElementById("error-state"),
  errorMessage: document.getElementById("error-message"),
  retryBtn: document.getElementById("retry-btn"),
  emptyState: document.getElementById("empty-state"),
  emptyMessage: document.getElementById("empty-message"),
  emptyClearBtn: document.getElementById("empty-clear-btn"),
  jobList: document.getElementById("job-list"),
};

function toTitleCase(text) {
  return text
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ""))
    .join(" ");
}

function normalizeCity(city) {
  if (!city) {
    return "";
  }
  const collapsed = String(city).trim().replace(/\s+/g, " ");
  if (!collapsed) {
    return "";
  }
  const alias = CITY_ALIASES[collapsed.toLowerCase()];
  return alias || toTitleCase(collapsed);
}

function minYears(experience) {
  if (!experience) {
    return null;
  }
  const normalized = String(experience).toLowerCase();
  if (normalized.includes("fresher") || normalized.includes("intern")) {
    return 0;
  }
  const matches = normalized.match(/\d+/g);
  if (!matches || matches.length === 0) {
    return null;
  }
  return Math.min(...matches.map((n) => Number.parseInt(n, 10)));
}

function isFresher(job) {
  const years = minYears(job.experience);
  return years !== null && years <= 1;
}

function isSafeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl).trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function canonicalUrl(rawUrl) {
  if (!rawUrl) {
    return "";
  }
  try {
    const parsed = new URL(String(rawUrl).trim());
    const kept = [];
    for (const [key, value] of parsed.searchParams.entries()) {
      const lowerKey = key.toLowerCase();
      if (!lowerKey.startsWith("utm_") && !TRACKING_PARAMS.has(lowerKey)) {
        kept.push([key, value]);
      }
    }
    const queryString = new URLSearchParams(kept).toString();
    const base = `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${parsed.pathname}`;
    return queryString ? `${base}?${queryString}` : base;
  } catch {
    return String(rawUrl).trim();
  }
}

function dedupeJobs(jobs) {
  const seenKeys = new Set();
  const seenUrls = new Set();
  const uniqueJobs = [];

  for (const job of jobs) {
    const company = String(job.company || "").trim().toLowerCase();
    const title = String(job.title || "").trim().toLowerCase();
    const city = String(job.city || "").trim().toLowerCase();
    const key = `${company}|||${title}|||${city}`;
    const cleanUrl = canonicalUrl(job.url);

    if (seenKeys.has(key) || (cleanUrl && seenUrls.has(cleanUrl))) {
      continue;
    }

    seenKeys.add(key);
    if (cleanUrl) {
      seenUrls.add(cleanUrl);
    }
    uniqueJobs.push(job);
  }

  return uniqueJobs;
}

function buildFresherFeed(rawJobs) {
  return dedupeJobs(rawJobs)
    .filter(isFresher)
    .map((job) => ({
      ...job,
      city: normalizeCity(job.city),
    }))
    .sort((a, b) => String(b.posted_on || "").localeCompare(String(a.posted_on || "")));
}

function formatDate(isoDate) {
  if (!isoDate) {
    return "";
  }
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function populateCityOptions(jobs) {
  const cities = Array.from(new Set(jobs.map((job) => job.city).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );

  elements.cityFilter.innerHTML = '<option value="">All Cities</option>';
  for (const city of cities) {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    elements.cityFilter.appendChild(option);
  }
}

function getFilteredJobs() {
  const query = state.searchQuery.trim().toLowerCase();
  const selectedCity = state.selectedCity;

  return state.fresherJobs.filter((job) => {
    if (selectedCity && job.city !== selectedCity) {
      return false;
    }
    if (query && !String(job.title || "").toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });
}

function createJobCard(job) {
  const item = document.createElement("li");
  item.className = "job-card";

  const top = document.createElement("div");
  top.className = "job-card-top";

  const metaRow = document.createElement("div");
  metaRow.className = "job-meta-row";

  if (job.id) {
    const idBadge = document.createElement("span");
    idBadge.className = "job-id";
    idBadge.textContent = job.id;
    metaRow.appendChild(idBadge);
  }

  if (job.posted_on) {
    const dateEl = document.createElement("time");
    dateEl.className = "job-date";
    dateEl.dateTime = job.posted_on;
    dateEl.textContent = formatDate(job.posted_on);
    metaRow.appendChild(dateEl);
  }

  const titleEl = document.createElement("h2");
  titleEl.className = "job-title";
  titleEl.textContent = job.title || "Untitled Role";

  const companyEl = document.createElement("p");
  companyEl.className = "job-company";
  companyEl.textContent = job.company || "Company not listed";

  const badges = document.createElement("div");
  badges.className = "job-badges";

  if (job.city) {
    const cityBadge = document.createElement("span");
    cityBadge.className = "badge badge-city";
    cityBadge.textContent = job.city;
    badges.appendChild(cityBadge);
  }

  if (job.experience) {
    const expBadge = document.createElement("span");
    expBadge.className = "badge badge-exp";
    expBadge.textContent = job.experience;
    badges.appendChild(expBadge);
  }

  top.appendChild(metaRow);
  top.appendChild(titleEl);
  top.appendChild(companyEl);
  top.appendChild(badges);

  item.appendChild(top);

  if (job.url && isSafeHttpUrl(job.url)) {
    const footer = document.createElement("div");
    footer.className = "job-card-footer";

    const link = document.createElement("a");
    link.className = "apply-link";
    link.href = job.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "View listing";
    link.setAttribute("aria-label", `View ${job.title || "job"} at ${job.company || "company"}`);

    footer.appendChild(link);
    item.appendChild(footer);
  }

  return item;
}

function updateSummary(filteredCount) {
  const total = state.fresherJobs.length;
  const hasCity = Boolean(state.selectedCity);
  const hasQuery = Boolean(state.searchQuery.trim());
  const hasActiveFilters = hasCity || hasQuery;

  const noun = filteredCount === 1 ? "job" : "jobs";
  let text = `Showing ${filteredCount} of ${total} fresher ${noun}`;
  if (hasCity) {
    text += ` in ${state.selectedCity}`;
  }
  if (hasQuery) {
    text += ` matching "${state.searchQuery.trim()}"`;
  }

  elements.resultsSummary.textContent = text;
  elements.resultsToolbar.hidden = false;
  elements.clearFiltersBtn.hidden = !hasActiveFilters;
  elements.clearSearchBtn.hidden = !state.searchQuery;
}

function renderJobs() {
  const filteredJobs = getFilteredJobs();
  updateSummary(filteredJobs.length);

  elements.loadingState.hidden = true;
  elements.errorState.hidden = true;

  if (filteredJobs.length === 0) {
    elements.jobList.hidden = true;
    elements.jobList.innerHTML = "";
    elements.emptyState.hidden = false;
    return;
  }

  elements.emptyState.hidden = true;
  elements.jobList.hidden = false;

  const fragment = document.createDocumentFragment();
  for (const job of filteredJobs) {
    fragment.appendChild(createJobCard(job));
  }
  elements.jobList.innerHTML = "";
  elements.jobList.appendChild(fragment);
}

function clearAllFilters() {
  state.selectedCity = "";
  state.searchQuery = "";
  elements.cityFilter.value = "";
  elements.searchInput.value = "";
  renderJobs();
}

function showLoading() {
  elements.loadingState.hidden = false;
  elements.errorState.hidden = true;
  elements.emptyState.hidden = true;
  elements.jobList.hidden = true;
  elements.resultsToolbar.hidden = true;
}

function showError(message) {
  elements.loadingState.hidden = true;
  elements.emptyState.hidden = true;
  elements.jobList.hidden = true;
  elements.resultsToolbar.hidden = true;
  elements.errorMessage.textContent = message;
  elements.errorState.hidden = false;
}

async function loadJobs() {
  showLoading();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch job data (HTTP ${response.status}).`);
    }
    const rawJobs = await response.json();
    if (!Array.isArray(rawJobs)) {
      throw new Error("Job dataset is not in the expected list format.");
    }

    state.fresherJobs = buildFresherFeed(rawJobs);
    populateCityOptions(state.fresherJobs);
    renderJobs();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not load the fresher job dataset.";
    showError(message);
  }
}

elements.searchInput.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderJobs();
});

elements.clearSearchBtn.addEventListener("click", () => {
  state.searchQuery = "";
  elements.searchInput.value = "";
  elements.searchInput.focus();
  renderJobs();
});

elements.cityFilter.addEventListener("change", (event) => {
  state.selectedCity = event.target.value;
  renderJobs();
});

elements.clearFiltersBtn.addEventListener("click", clearAllFilters);
elements.emptyClearBtn.addEventListener("click", clearAllFilters);
elements.retryBtn.addEventListener("click", loadJobs);

elements.filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

loadJobs();
