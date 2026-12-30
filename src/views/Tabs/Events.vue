<template>
  <div class="events-container" :class="isDark ? 'theme-dark' : 'theme-light'">
    <!-- Top Bar -->
    <div class="top-bar">
      <div class="title-area">
        <h2 class="title">Events</h2>
        <span class="date-text">{{ date.display }}</span>
      </div>

      <div class="dropdown-area">
        <ShareButton
          type="events"
          :params="{ filter: selectedFilter }"
          label="Family Events"
          message="View upcoming family events (view only, no PIN needed):"
          compact
        />
        <select v-model="selectedFilter" class="filter-select">
          <option value="today">Today</option>
          <option value="current">This Month ({{ currentMonth.name }})</option>
          <option value="past">Last Month ({{ lastMonth.name }})</option>
          <option value="future">Next Month ({{ nextMonth.name }})</option>
          <option value="all">All 3 Months</option>
        </select>
      </div>
    </div>

    <!-- Loading -->
    <div class="loading-box" v-if="loading">
      <div class="spinner-border"></div>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredEvents.length === 0" class="empty-box">
      <img
        src="@/assets/events/empty_events.png"
        height="110"
        alt="No Events"
      />
      <h4 class="empty-title mt-3 mb-1">No events found</h4>
      <p class="empty-subtitle">
        There are no events for {{ filterLabel }}.
      </p>
    </div>

    <!-- Cards Grid -->
    <div class="events-grid" v-else>
      <div
        v-for="(event, index) in filteredEvents"
        :key="event._id ? (event._id + '-' + event.type + '-' + index) : index"
        class="event-card"
        :class="[getCardClass(event), { 'is-today': event.is_today }]"
      >
        <!-- Colored Top Strip for Instant Recognition -->
        <div class="card-accent-strip"></div>

        <!-- Clean Header Row (No overlapping avatar!) -->
        <div class="card-top-row">
          <span class="type-badge" :class="'badge-' + getCategorySlug(event)">
            <i :class="getCategoryIcon(event.type)"></i>
            <span>{{ getCategoryTitle(event.type) }}</span>
          </span>

          <span class="when-badge" :class="{ 'when-today': event.is_today, 'when-soon': isUpcoming(event) }">
            <i v-if="event.is_today" class="icofont-star mr-1"></i>
            {{ event.is_today ? 'Today!' : getRelativeDays(event) }}
          </span>
        </div>

        <!-- Person Row -->
        <div class="card-person" @click="openMember(event)" title="View profile">
          <div class="person-avatar">
            <img
              v-if="store.state.images && store.state.images[event._id]"
              :src="'data:image/png;base64, ' + store.state.images[event._id]"
              :alt="event.name"
            />
            <img v-else src="@/assets/dp.png" alt="Member" />
          </div>
          <div class="person-meta">
            <h4 class="person-name">{{ event.name }}</h4>
            <div class="event-date-line">
              <i class="icofont-calendar"></i>
              <span>{{ getDateCaption(event) }}</span>
            </div>
          </div>
        </div>

        <!-- Type-Specific Body -->
        <!-- 1. BIRTHDAY (Clean Layout with Colorful Cake) -->
        <div v-if="event.type == 1" class="event-body bday-body">
          <div class="bday-callout">
            <img src="@/assets/events/bday.png" alt="Birthday cake" class="bday-cake-img" />
            <div class="bday-text">
              <span class="bday-age">{{ getAnniversaryNumber(event.dob || event.date) }} Birthday</span>
              <span class="bday-sub">{{ event.is_today ? 'Wish them a happy birthday today!' : formatDateChip(event) }}</span>
            </div>
          </div>
        </div>

        <!-- 2. MEMORIAL -->
        <div v-else-if="event.type == 2" class="event-body memorial-body">
          <div class="memorial-callout">
            <i class="icofont-candle memorial-icon"></i>
            <div class="memorial-text">
              <span class="memorial-title">Remembering {{ getAnniversaryNumber(event.died_on || event.date) }} year</span>
              <span class="memorial-sub">{{ formatDateChip(event) }}</span>
            </div>
          </div>
        </div>

        <!-- 3. MEMORY -->
        <div v-else class="event-body memory-body">
          <h5 class="memory-title" :title="event.title">{{ event.title }}</h5>
          <p v-if="cleanSnippet(event.content)" class="memory-desc">
            {{ cleanSnippet(event.content) }}
          </p>
          <a
            v-if="extractUrl(event.content)"
            :href="extractUrl(event.content)"
            target="_blank"
            rel="noopener noreferrer"
            class="memory-link"
          >
            <i class="icofont-external-link"></i> Open photos / link
          </a>
        </div>

        <!-- Bottom Action Bar -->
        <div class="card-footer-row">
          <button type="button" class="card-btn primary" @click="openMember(event)">
            <i class="icofont-user-alt-4"></i>
            <span>View Profile</span>
          </button>
          <router-link
            :to="{ name: 'PersonTimeline', params: { id: $route.params.id, member: event._id } }"
            class="card-btn icon-only"
            title="View timeline"
          >
            <i class="icofont-sand-clock"></i>
          </router-link>
        </div>
      </div>
    </div>

    <!-- Person Profile Drawer -->
    <MemberData
      v-if="selectedMemberId"
      :key="selectedMemberId"
      :member-id="selectedMemberId"
      @close="selectedMemberId = null"
    />
  </div>
</template>

<script>
import ProdData from "@/data.js";
import axios from "axios";
import moment from "moment";
import { getNormalDisplayDate, getAPIFormat } from "@/util/helper";
import Store from "@/store/index";
import MemberData from "@/components/MemberData/MemberData.vue";
import ShareButton from "@/components/ShareButton.vue";

export default {
  name: "Events",
  components: {
    MemberData,
    ShareButton,
  },
  data() {
    return {
      date: {
        display: getNormalDisplayDate(),
        api: getAPIFormat(),
      },
      loading: true,
      store: {},
      selectedMemberId: null,
      events: [],
      selectedFilter: "today",
      lastMonth: this.getMonthMeta(-1),
      currentMonth: this.getMonthMeta(0),
      nextMonth: this.getMonthMeta(1),
    };
  },
  computed: {
    isDark() {
      return (Store.state.theme || "light") === "dark";
    },
    filterLabel() {
      if (this.selectedFilter === "today") return "today";
      if (this.selectedFilter === "current") return this.currentMonth.name;
      if (this.selectedFilter === "past") return this.lastMonth.name;
      if (this.selectedFilter === "future") return this.nextMonth.name;
      return "these months";
    },
    filteredEvents() {
      let list = [];
      if (this.selectedFilter === "today") {
        list = this.events.filter((e) => e.is_today);
      } else if (this.selectedFilter === "current") {
        list = this.events.filter((e) => e.period === "current");
      } else if (this.selectedFilter === "past") {
        list = this.events.filter((e) => e.period === "past");
      } else if (this.selectedFilter === "future") {
        list = this.events.filter((e) => e.period === "future");
      } else {
        list = [...this.events];
      }

      // Today first, then Birthdays first within same day, then chronological
      return list.sort((a, b) => {
        if (a.is_today && !b.is_today) return -1;
        if (!a.is_today && b.is_today) return 1;
        const dayDiff = (a.event_day || 0) - (b.event_day || 0);
        if (dayDiff !== 0) return dayDiff;
        return (a.type || 3) - (b.type || 3);
      });
    },
  },
  methods: {
    getMonthMeta(offset) {
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ];
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() + offset);
      return {
        number: d.getMonth() + 1,
        name: monthNames[d.getMonth()],
        year: d.getFullYear(),
      };
    },
    getOrdinal(n) {
      if (!n) return "th";
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return s[(v - 20) % 10] || s[v] || s[0] || "th";
    },
    formatDateChip(event) {
      const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const m = event.event_month ? shortMonths[event.event_month - 1] : "";
      const d = event.event_day || "";
      return `${d}${this.getOrdinal(d)} ${m}`;
    },
    formatEventDateFull(event) {
      const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const m = event.event_month ? shortMonths[event.event_month - 1] : "";
      const d = event.event_day || "";
      const dateStr = event.dob || event.died_on || event.date;
      let year = "";
      if (dateStr && moment(dateStr).isValid()) {
        year = moment(dateStr).year();
      }
      if (d && m && year) return `${d}${this.getOrdinal(d)} ${m} ${year}`;
      if (d && m) return `${d}${this.getOrdinal(d)} ${m}`;
      return `${m} ${year}`.trim();
    },
    getDateCaption(event) {
      if (event.type == 1) return `Born ${this.formatEventDateFull(event)}`;
      if (event.type == 2) return `Passed away ${this.formatEventDateFull(event)}`;
      return this.formatEventDateFull(event);
    },
    getAnniversaryNumber(dateStr) {
      if (!dateStr) return "1st";
      const eventYear = moment(dateStr).year();
      const currentYear = moment().year();
      const diff = currentYear - eventYear;
      const num = diff > 0 ? diff : 1;
      return `${num}${this.getOrdinal(num)}`;
    },
    extractUrl(text) {
      if (!text) return "";
      const match = String(text).match(/https?:\/\/[^\s]+/i);
      return match ? match[0] : "";
    },
    cleanSnippet(text) {
      if (!text) return "";
      return String(text).replace(/https?:\/\/[^\s]+/gi, "").trim();
    },
    openMember(event) {
      if (!event || !event._id) return;
      this.selectedMemberId = event._id;
    },
    getCardClass(event) {
      if (event.type === 1) return "is-bday";
      if (event.type === 2) return "is-memorial";
      return "is-memory";
    },
    getCategorySlug(event) {
      if (event.type === 1) return "bday";
      if (event.type === 2) return "memorial";
      return "memory";
    },
    getCategoryTitle(type) {
      if (type === 1) return "Birthday";
      if (type === 2) return "In Memory";
      return "Memory";
    },
    getCategoryIcon(type) {
      if (type === 1) return "icofont-birthday-cake";
      if (type === 2) return "icofont-candle";
      return "icofont-star";
    },
    getRelativeDays(event) {
      if (event.is_today) return "Today";
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let year = today.getFullYear();
      if (event.period === "past" && today.getMonth() === 0 && event.event_month === 12) {
        year -= 1;
      } else if (event.period === "future" && today.getMonth() === 11 && event.event_month === 1) {
        year += 1;
      }

      const targetDate = new Date(year, event.event_month - 1, event.event_day);
      targetDate.setHours(0, 0, 0, 0);

      const diffDays = Math.round((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Tomorrow";
      if (diffDays === -1) return "Yesterday";
      if (diffDays > 1 && diffDays <= 30) return `In ${diffDays} days`;
      if (diffDays < -1 && diffDays >= -30) return `${Math.abs(diffDays)} days ago`;
      return this.formatDateChip(event);
    },
    isUpcoming(event) {
      if (event.is_today) return false;
      if (event.period === "future") return true;
      if (event.period === "current") {
        return (event.event_day || 0) > new Date().getDate();
      }
      return false;
    },
    normalizeEvents(rawEvents) {
      const today = new Date();
      const currentDay = today.getDate();
      const currentMonthNum = today.getMonth() + 1;
      const lastMonthNum = this.lastMonth.number;
      const nextMonthNum = this.nextMonth.number;

      return (rawEvents || []).map((item) => {
        const event = { ...item };
        let eventDay = event.event_day || event.dob_d || event.dod_d || event.d;
        let eventMonth = event.event_month || event.dob_m || event.dod_m || event.m;

        if (!eventDay || !eventMonth) {
          const dateStr = event.dob || event.died_on || event.date;
          if (dateStr) {
            const parts = dateStr.split("-");
            if (parts.length >= 3) {
              eventMonth = parseInt(parts[1], 10);
              eventDay = parseInt(parts[2], 10);
            }
          }
        }

        event.event_day = eventDay || 1;
        event.event_month = eventMonth || currentMonthNum;
        event.is_today = event.event_day === currentDay && event.event_month === currentMonthNum;

        if (event.event_month === currentMonthNum) event.period = "current";
        else if (event.event_month === lastMonthNum) event.period = "past";
        else if (event.event_month === nextMonthNum) event.period = "future";
        else event.period = "current";

        return event;
      });
    },
  },
  mounted() {
    const qFilter = this.$route.query && this.$route.query.filter;
    if (qFilter && ["today", "current", "past", "future", "all"].includes(qFilter)) {
      this.selectedFilter = qFilter;
    }
    this.store = Store;
    const surname = this.$route.params.id || "";
    const eventsUrl = `${ProdData.getHostURL()}/events/?date=${this.date.api}&surname=${surname}&range=3months`;

    axios
      .get(eventsUrl)
      .then((response) => {
        this.events = Array.isArray(response.data) ? this.normalizeEvents(response.data) : [];
      })
      .catch((err) => {
        console.error("Error fetching events:", err);
        this.events = [];
      })
      .finally(() => {
        this.loading = false;
      });
  },
};
</script>

<style scoped>
.events-container {
  max-width: 1080px;
  margin: 0 auto;
  min-height: calc(100vh - 120px);
  padding: 0 16px 48px;
}

/* Top Bar */
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 0 16px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 24px;
}

.title-area {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
}

.date-text {
  font-size: 13.5px;
  color: var(--text-subtle);
}

.dropdown-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-select {
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 500;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
  cursor: pointer;
  outline: none;
}

.filter-select:focus {
  border-color: var(--primary);
}

.loading-box {
  display: flex;
  justify-content: center;
  padding: 60px 0;
}

.empty-box {
  max-width: 460px;
  margin: 40px auto;
  padding: 36px 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  text-align: center;
}

.empty-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}

.empty-subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0;
}

/* Grid */
.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 18px;
}

/* Event Card */
.event-card {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  transition: border-color 0.15s ease;
}

.event-card > * {
  position: relative;
  z-index: 1;
}

.card-accent-strip {
  height: 4px;
  width: 100%;
  background: var(--border-strong);
}

/* Birthday: keep normal card surface, accent only the top border + subtle confetti bg */
.event-card.is-bday::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: url("~@/assets/events/birthdaybg.png");
  background-repeat: no-repeat;
  background-position: top center;
  background-size: 100% auto;
  opacity: 0.14;
  pointer-events: none;
  z-index: 0;
}
.theme-dark .event-card.is-bday::before {
  opacity: 0.12;
}
.event-card.is-bday .card-accent-strip {
  background: #ec4899;
}
.event-card.is-bday.is-today {
  border-color: #ec4899;
}
.event-card.is-bday.is-today .card-accent-strip {
  height: 5px;
}

/* Memorial: calm neutral */
.event-card.is-memorial .card-accent-strip {
  background: var(--text-subtle);
}

/* Memory: clean primary accent */
.event-card.is-memory .card-accent-strip {
  background: var(--primary);
}

/* Card Top Row */
.card-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px 0;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.badge-bday {
  background: rgba(236, 72, 153, 0.1);
  color: #db2777;
  border: 1px solid rgba(236, 72, 153, 0.35);
}
.theme-dark .badge-bday {
  background: rgba(236, 72, 153, 0.14);
  color: #f472b6;
  border-color: rgba(244, 114, 182, 0.38);
}

.badge-memorial {
  background: var(--surface-2);
  color: var(--text-muted);
  border: 1px solid var(--border-strong);
}

.badge-memory {
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.when-badge {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-subtle);
}

.when-badge.when-soon {
  color: var(--primary);
  font-weight: 600;
}

.when-badge.when-today {
  color: #db2777;
  background: rgba(236, 72, 153, 0.1);
  border: 1px solid rgba(236, 72, 153, 0.35);
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 700;
}
.theme-dark .when-badge.when-today {
  color: #f472b6;
  background: rgba(236, 72, 153, 0.14);
  border-color: rgba(244, 114, 182, 0.38);
}

/* Person Row */
.card-person {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px 12px;
  cursor: pointer;
}

.person-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid var(--border-strong);
  background: var(--surface-2);
  flex-shrink: 0;
}

.is-bday .person-avatar {
  border-color: #ec4899;
}

.is-memory .person-avatar {
  border-color: var(--primary);
}

.person-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.person-meta {
  min-width: 0;
  flex: 1;
}

.person-name {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.event-date-line {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  color: var(--text-subtle);
}

/* Body */
.event-body {
  padding: 0 16px 14px;
  flex: 1;
}

.bday-callout {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.bday-cake-img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  flex-shrink: 0;
}

.bday-text {
  display: flex;
  flex-direction: column;
}

.bday-age {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
}

.bday-sub {
  font-size: 12.5px;
  color: var(--text-subtle);
}

.memorial-callout {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.memorial-icon {
  font-size: 22px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.memorial-text {
  display: flex;
  flex-direction: column;
}

.memorial-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.memorial-sub {
  font-size: 12.5px;
  color: var(--text-subtle);
}

.memory-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 6px;
}

.memory-desc {
  font-size: 13.5px;
  color: var(--text-muted);
  margin: 0 0 8px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.memory-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--primary);
  text-decoration: none;
}

.memory-link:hover {
  text-decoration: underline;
}

/* Footer Actions */
.card-footer-row {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  background: transparent;
}

.card-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  text-decoration: none;
}

.card-btn.primary {
  flex: 1;
}

.card-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.card-btn.icon-only {
  width: 38px;
  padding: 0;
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .events-grid {
    grid-template-columns: 1fr;
  }
}
</style>
