<template>
  <div class="events-container" :class="isDark ? 'theme-dark' : 'theme-light'">
    <!-- Simple Top Bar -->
    <div class="top-bar">
      <div class="title-area">
        <h2 class="title font-weight-bold">Events</h2>
        <span class="date-text">{{ date.display }}</span>
      </div>

      <!-- Simple Dropdown on the Top Right -->
      <div class="dropdown-area" style="display: flex; align-items: center; gap: 8px;">
        <ShareButton type="events" :params="{ filter: selectedFilter }" label="Family Events" message="View upcoming family events (view only, no PIN needed):" compact />
        <select v-model="selectedFilter" class="filter-select">
          <option value="today">Today</option>
          <option value="current">Current Month ({{ currentMonth.name }})</option>
          <option value="past">Last Month ({{ lastMonth.name }})</option>
          <option value="future">Next Month ({{ nextMonth.name }})</option>
          <option value="all">All 3 Months</option>
        </select>
      </div>
    </div>

    <!-- Loading Spinner -->
    <div class="loading-box" v-if="loading">
      <div class="spinner-border spinner-border-sm"></div>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredEvents.length === 0">
      <center class="glass-card mt-5 p-5 empty-box">
        <img
          src="@/assets/events/empty_events.png"
          height="130"
          class="empty-img"
          alt="No Events"
        />
        <h4 class="mt-4 font-weight-bold empty-title">No Events Found</h4>
        <p class="empty-subtitle">
          There are no events recorded for {{ filterLabel }}.
        </p>
      </center>
    </div>

    <!-- Direct Grid of Event Cards -->
    <div class="row events-grid-row mt-4" v-else>
      <div
        class="col-12 col-sm-6 col-lg-4 event-col"
        v-for="(event, index) in filteredEvents"
        :key="event._id ? (event._id + '-' + index) : index"
        :style="{ '--i': index }"
      >
        <div
          class="event-card-modern"
          :class="[getCardClass(event), { 'card-is-today': event.is_today }]"
        >
          <!-- Top Illustrated Event Scene Banner (Relevant Visual Images & Icons) -->
          <div class="card-scene-banner" :class="'scene-' + getCategorySlug(event)">
            <!-- Floating Top Badges (Category & Relative Date) -->
            <div class="card-header-bar">
              <div class="category-badge" :class="'cat-' + getCategorySlug(event)">
                <i :class="getCategoryIcon(event.type)"></i>
                <span>{{ getCategoryTitle(event.type) }}</span>
              </div>

              <div class="date-badge-wrap">
                <span class="badge-pill-today" v-if="event.is_today">
                  <span class="pulse-beacon"></span> TODAY 🎉
                </span>
                <span class="badge-pill-relative" :class="{ 'is-upcoming': isUpcoming(event) }" v-else>
                  <i class="icofont-wall-clock mr-1" v-if="isUpcoming(event)"></i>
                  {{ getRelativeDays(event) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Card Body Content -->
          <div class="card-main-content">
            <!-- Modern Avatar with Glowing Halo & Category Glyph -->
            <div
              class="avatar-container"
              @click="openMember(event)"
              title="Click to view profile"
            >
              <div class="avatar-ring">
                <img
                  :src="'data:image/png;base64, ' + store.state.images[event._id]"
                  v-if="store.state.images && store.state.images[event._id]"
                  :alt="event.name"
                />
                <img src="@/assets/dp.png" v-else alt="Member" />
              </div>

              <!-- Animated Micro-Glyph Badge -->
              <div class="avatar-glyph" :class="'glyph-' + getCategorySlug(event)">
                <i :class="getCategoryGlyph(event.type)"></i>
              </div>
            </div>

            <!-- Person Name -->
            <h4
              class="member-name font-weight-bold"
              :title="event.name"
              @click="openMember(event)"
            >
              {{ event.name }}
            </h4>

            <!-- Category Specific Theme Tag -->
            <div class="event-theme-tag" :class="'tag-' + getCategorySlug(event)">
              <i class="icofont-birthday-cake mr-1" v-if="event.type == 1"></i>
              <i class="icofont-candle mr-1" v-else-if="event.type == 2"></i>
              <i class="icofont-badge mr-1" v-else></i>
              <span>{{ getThemeTagText(event.type) }}</span>
            </div>

            <!-- Category Specific Highlight Content -->
            <!-- 1. BIRTHDAY -->
            <div class="event-highlight-box" v-if="event.type == 1">
              <div class="anniversary-pill anniv-bday">
                <i class="icofont-gift mr-1"></i>
                <span class="anniv-number">
                  {{ getAnniversaryNumber(event.dob || event.date) }}
                </span>
                <span class="anniv-label">Birth Anniversary</span>
              </div>
              <div class="event-date-subtext">
                <i class="icofont-calendar mr-1 text-primary"></i>
                Born on {{ formatEventDateFull(event) }}
              </div>
            </div>

            <!-- 2. MEMORIAL -->
            <div class="event-highlight-box" v-else-if="event.type == 2">
              <div class="anniversary-pill anniv-memorial">
                <i class="icofont-candle mr-1"></i>
                <span class="anniv-number">
                  {{ getAnniversaryNumber(event.died_on || event.date) }}
                </span>
                <span class="anniv-label">Memorial Remembrance</span>
              </div>
              <div class="event-date-subtext">
                <i class="icofont-clock-time mr-1 text-purple"></i>
                Departed on {{ formatEventDateFull(event) }}
              </div>
            </div>

            <!-- 3. MILESTONE / TIMELINE -->
            <div class="event-highlight-box milestone-box" v-else>
              <div class="milestone-headline font-weight-bold" :title="event.title">
                <i class="icofont-star-alt-1 mr-1 text-warning"></i>
                {{ event.title }}
              </div>
              <p class="milestone-snippet" v-if="event.content" :title="event.content">
                {{ event.content }}
              </p>
              <div class="event-date-subtext">
                <i class="icofont-badge mr-1 text-warning"></i>
                Recorded on {{ formatEventDateFull(event) }}
              </div>
            </div>

            <!-- Card Bottom Actions -->
            <div class="card-actions-row">
              <button
                class="btn-action-view"
                @click="openMember(event)"
                title="View full person profile"
              >
                <i class="icofont-user-alt-4 mr-1"></i>
                <span>View Profile</span>
              </button>

              <router-link
                v-if="event.type == 3"
                :to="{
                  name: 'PersonTimeline',
                  params: { id: $route.params.id, member: event._id },
                }"
                class="btn-action-timeline ml-2"
                title="View in Timeline"
              >
                <i class="icofont-sand-clock"></i>
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Person Profile View Drawer (on same page) -->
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

import ShareButton from "@/components/ShareButton";

export default {
  components: {
    ShareButton, ShareButton },
  name: "Events",
  components: {
    MemberData
  },
  data() {
    return {
      date: {
        display: getNormalDisplayDate(),
        api: getAPIFormat()
      },
      loading: true,
      store: {},
      selectedMemberId: null,
      events: [],
      selectedFilter: "today", // Default: Today
      lastMonth: this.getMonthMeta(-1),
      currentMonth: this.getMonthMeta(0),
      nextMonth: this.getMonthMeta(1)
    };
  },
  filters: {
    anivCalc(value) {
      if (!value) return 1;
      let eventYear = moment(value).year();
      let currentYear = moment().year();
      let diff = currentYear - eventYear;
      return diff > 0 ? diff : 1;
    }
  },
  computed: {
    isDark() {
      return (Store.state.theme || "dark") === "dark";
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
        list = this.events.filter(e => e.is_today);
      } else if (this.selectedFilter === "current") {
        list = this.events.filter(e => e.period === "current");
      } else if (this.selectedFilter === "past") {
        list = this.events.filter(e => e.period === "past");
      } else if (this.selectedFilter === "future") {
        list = this.events.filter(e => e.period === "future");
      } else {
        // 'all'
        list = [...this.events];
      }

      // Sort: Today's events first, then chronological by day
      return list.sort((a, b) => {
        if (a.is_today && !b.is_today) return -1;
        if (!a.is_today && b.is_today) return 1;
        return (a.event_day || 0) - (b.event_day || 0);
      });
    }
  },
  methods: {
    getMonthMeta(offset) {
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() + offset);
      return {
        number: d.getMonth() + 1,
        name: monthNames[d.getMonth()],
        year: d.getFullYear()
      };
    },

    formatDateChip(event) {
      const shortMonths = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
      ];
      const m = event.event_month ? shortMonths[event.event_month - 1] : "";
      const d = event.event_day || "";
      const suffix = this.getOrdinal(d);
      return `${m} ${d}${suffix}`;
    },

    getOrdinal(n) {
      if (!n) return "th";
      let s = ["th", "st", "nd", "rd"];
      let v = n % 100;
      return s[(v - 20) % 10] || s[v] || s[0] || "th";
    },

    openMember(event) {
      if (!event || !event._id) return;
      this.selectedMemberId = event._id;
    },

    getCardClass(event) {
      if (event.type === 1) return "card-type-bday";
      if (event.type === 2) return "card-type-memorial";
      return "card-type-milestone";
    },

    getCategorySlug(event) {
      if (event.type === 1) return "bday";
      if (event.type === 2) return "memorial";
      return "milestone";
    },

    getCategoryTitle(type) {
      if (type === 1) return "Birthday";
      if (type === 2) return "Memorial";
      return "Memory";
    },

    getCategoryIcon(type) {
      if (type === 1) return "icofont-birthday-cake";
      if (type === 2) return "icofont-candle";
      return "icofont-badge";
    },

    getCategoryGlyph(type) {
      if (type === 1) return "icofont-gift";
      if (type === 2) return "icofont-candle";
      return "icofont-star-alt-1";
    },

    getThemeTagText(type) {
      if (type === 1) return "Birthday Celebration";
      if (type === 2) return "In Loving Memory";
      return "Memory";
    },

    getAnniversaryNumber(dateStr) {
      if (!dateStr) return "1st";
      const eventYear = moment(dateStr).year();
      const currentYear = moment().year();
      const diff = currentYear - eventYear;
      const num = diff > 0 ? diff : 1;
      return `${num}${this.getOrdinal(num)}`;
    },

    formatEventDateFull(event) {
      const shortMonths = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
      ];
      const m = event.event_month ? shortMonths[event.event_month - 1] : "";
      const d = event.event_day || "";
      const suffix = this.getOrdinal(d);

      const dateStr = event.dob || event.died_on || event.date;
      let year = "";
      if (dateStr && moment(dateStr).isValid()) {
        year = moment(dateStr).year();
      }

      if (d && m && year) return `${d}${suffix} ${m} ${year}`;
      if (d && m) return `${d}${suffix} ${m}`;
      return `${m} ${year}`.trim();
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

      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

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
        const today = new Date().getDate();
        return (event.event_day || 0) > today;
      }
      return false;
    },

    normalizeEvents(rawEvents) {
      const today = new Date();
      const currentDay = today.getDate();
      const currentMonthNum = today.getMonth() + 1;
      const lastMonthNum = this.lastMonth.number;
      const nextMonthNum = this.nextMonth.number;

      return (rawEvents || []).map(item => {
        let event = { ...item };
        let eventDay = event.event_day || event.dob_d || event.dod_d || event.d;
        let eventMonth = event.event_month || event.dob_m || event.dod_m || event.m;

        if (!eventDay || !eventMonth) {
          const dateStr = event.dob || event.died_on || event.date;
          if (dateStr) {
            const parts = dateStr.split("-");
            if (parts.length >= 3) {
              eventMonth = parseInt(parts[1]);
              eventDay = parseInt(parts[2]);
            }
          }
        }

        event.event_day = eventDay || 1;
        event.event_month = eventMonth || currentMonthNum;
        event.is_today = (event.event_day === currentDay && event.event_month === currentMonthNum);

        if (event.event_month === currentMonthNum) {
          event.period = "current";
        } else if (event.event_month === lastMonthNum) {
          event.period = "past";
        } else if (event.event_month === nextMonthNum) {
          event.period = "future";
        } else {
          event.period = "current";
        }

        return event;
      });
    }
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
      .then(response => {
        const data = response.data;
        if (Array.isArray(data)) {
          this.events = this.normalizeEvents(data);
        } else {
          this.events = [];
        }
      })
      .catch(err => {
        console.error("Error fetching events:", err);
        this.events = [];
      })
      .finally(() => {
        this.loading = false;
      });
  }
};
</script>

<style scoped>
.events-container {
  max-width: 1080px;
  margin: 0 auto;
  min-height: calc(100vh - 120px);
  padding: 0 16px 48px;
}

/* ================= Clean Top Bar ================= */
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 6px 18px 6px;
  border-bottom: 1px solid var(--surface-2);
}

.theme-light .top-bar {
  border-bottom-color: var(--border);
}

.title-area {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.title {
  margin: 0;
  font-size: 26px;
  color: var(--primary);
}

.theme-light .title {
  color: var(--primary);
}

.date-text {
  font-size: 14px;
  color: var(--primary);
}

.theme-light .date-text {
  color: var(--primary);
}

/* ================= Top Right Dropdown ================= */
.filter-select {
  padding: 8px 16px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  transition: all 0.25s ease;
}

.theme-dark .filter-select {
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text);
}

.theme-dark .filter-select:hover,
.theme-dark .filter-select:focus {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--primary);
}

.theme-dark .filter-select option {
  background: var(--surface);
  color: var(--text);
}

.theme-light .filter-select {
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
  
}

.theme-light .filter-select:hover,
.theme-light .filter-select:focus {
  border-color: var(--primary);
}

.theme-light .filter-select option {
  background: var(--surface);
  color: var(--text);
}

/* ================= Modern Event Cards Grid ================= */
.events-grid-row {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -12px;
  padding-bottom: 60px;
}

.event-col {
  padding: 14px 12px;
}

/* Base Modern Card */
.event-card-modern {
  position: relative;
  border-radius: 24px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  
  
  
  min-height: 380px;
}



/* Theme Dark Card Base */
.theme-dark .event-card-modern {
  background: var(--surface);
  border: 1px solid var(--surface-2);
  
  color: var(--text);
}

/* Theme Light Card Base */
.theme-light .event-card-modern {
  background: var(--surface);
  border: 1px solid var(--border);
  
  color: var(--text);
}

/* Card Hover Elevation & Dynamic Aura */
.event-card-modern:hover {
  transform: translateY(-8px);
}

.theme-dark .card-type-bday:hover {
  
  border-color: rgba(56, 189, 248, 0.4);
}

.theme-dark .card-type-memorial:hover {
  
  border-color: rgba(168, 85, 247, 0.4);
}

.theme-dark .card-type-milestone:hover {
  
  border-color: rgba(245, 158, 11, 0.4);
}

.theme-light .card-type-bday:hover {
  
  border-color: rgba(37, 99, 235, 0.3);
}

.theme-light .card-type-memorial:hover {
  
  border-color: rgba(124, 58, 237, 0.3);
}

.theme-light .card-type-milestone:hover {
  
  border-color: rgba(217, 119, 6, 0.3);
}

/* Today Special Card Treatment */
.card-is-today {
  border: 2px solid var(--primary) !important;
  
}

/* ================= Top Illustrated Scene Banner ================= */
.card-scene-banner {
  position: relative;
  padding: 12px 14px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.banner-svg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.svg-wave-bottom {
  fill: var(--surface);
  transition: fill 0.3s ease;
}

.theme-light .svg-wave-bottom {
  fill: rgba(255, 255, 255, 0.95);
}

/* SVG Scene Micro-Animations */
.anim-balloon-1 {
  transform-origin: 44px 95px;
  
}

.anim-balloon-2 {
  transform-origin: 68px 92px;
  
}

.anim-balloon-3 {
  transform-origin: 28px 95px;
  
}



.anim-flame {
  transform-origin: center bottom;
  
}

.anim-flame-delay {
  transform-origin: center bottom;
  
}



.anim-flame-aura {
  
}



.anim-sparkle-1 {  }
.anim-sparkle-2 {  }
.anim-sparkle-3 {  }



.anim-milestone-left {
  
}

.anim-milestone-right {
  
}



/* Card Header Bar (Badges over the scene banner) */
.card-header-bar {
  position: relative;
  z-index: 5;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px 0 14px;
}

/* Category Badge */
.category-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  
}

.cat-bday {
  background: rgba(2, 132, 199, 0.35);
  color: #e0f2fe;
  border: 1px solid rgba(56, 189, 248, 0.4);
}

.cat-memorial {
  background: rgba(124, 58, 237, 0.35);
  color: #f3e8ff;
  border: 1px solid rgba(192, 132, 252, 0.4);
}

.cat-milestone {
  background: rgba(180, 83, 9, 0.35);
  color: #fef3c7;
  border: 1px solid rgba(251, 191, 36, 0.4);
}

.theme-light .cat-bday {
  background: rgba(255, 255, 255, 0.85);
  color: #0369a1;
  border-color: #7dd3fc;
}

.theme-light .cat-memorial {
  background: rgba(255, 255, 255, 0.85);
  color: #6b21a8;
  border-color: #d8b4fe;
}

.theme-light .cat-milestone {
  background: rgba(255, 255, 255, 0.85);
  color: #92400e;
  border-color: var(--primary);
}

/* Date / Relative Time Badge */
.date-badge-wrap {
  display: flex;
  align-items: center;
}

.badge-pill-relative {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 11.5px;
  font-weight: 700;
  
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  transition: all 0.2s ease;
}

.badge-pill-relative.is-upcoming {
  background: rgba(14, 165, 233, 0.3);
  color: #bae6fd;
  border-color: rgba(56, 189, 248, 0.45);
}

.theme-light .badge-pill-relative {
  background: rgba(255, 255, 255, 0.85);
  color: #334155;
  border-color: var(--border);
}

.theme-light .badge-pill-relative.is-upcoming {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}

/* Pulsing TODAY Badge */
.badge-pill-today {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 20px;
  font-size: 11.5px;
  font-weight: 800;
  background: var(--danger);
  color: #ffffff;
  
  letter-spacing: 0.6px;
}

.pulse-beacon {
  width: 7px;
  height: 7px;
  background: var(--surface);
  border-radius: 50%;
  
}



/* Card Main Content */
.card-main-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 20px 22px 20px;
  flex: 1;
  text-align: center;
}

/* Overlapping Avatar Container with Glowing Aura & Category Glyph */
.avatar-container {
  position: relative;
  width: 84px;
  height: 84px;
  margin-top: -42px;
  margin-bottom: 12px;
  cursor: pointer;
  z-index: 6;
}

.avatar-ring {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  border: 3.5px solid #38bdf8;
  background: var(--surface);
  
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.card-type-memorial .avatar-ring {
  border-color: var(--primary);
  
}

.card-type-milestone .avatar-ring {
  border-color: var(--primary);
  
}

.card-is-today .avatar-ring {
  border-color: var(--primary) !important;
  
}

.avatar-ring img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.event-card-modern:hover .avatar-ring img {
  transform: scale(1.08);
}

.avatar-glyph {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: white;
  border: 2.5px solid #0f1123;
  
  
}

.theme-light .avatar-glyph {
  border-color: #ffffff;
}

.glyph-bday {
  background: var(--primary);
}

.glyph-memorial {
  background: var(--primary);
}

.glyph-milestone {
  background: var(--primary);
}



/* Category Theme Tag */
.event-theme-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 12px;
  border-radius: 12px;
  font-size: 11.5px;
  font-weight: 600;
  margin-bottom: 12px;
}

.tag-bday {
  background: rgba(56, 189, 248, 0.12);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.25);
}

.tag-memorial {
  background: rgba(168, 85, 247, 0.12);
  color: var(--primary);
  border: 1px solid rgba(168, 85, 247, 0.25);
}

.tag-milestone {
  background: rgba(245, 158, 11, 0.12);
  color: var(--primary);
  border: 1px solid rgba(245, 158, 11, 0.25);
}

.theme-light .tag-bday {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}

.theme-light .tag-memorial {
  background: #faf5ff;
  color: #7e22ce;
  border-color: #e9d5ff;
}

.theme-light .tag-milestone {
  background: #fffbeb;
  color: #b45309;
  border-color: var(--primary);
}

/* Member Name */
.member-name {
  font-size: 18.5px;
  font-weight: 700;
  margin: 0 0 10px 0;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  cursor: pointer;
  transition: color 0.2s ease;
}

.event-card-modern:hover .member-name {
  color: #38bdf8;
}

.card-type-memorial:hover .member-name {
  color: var(--primary);
}

.card-type-milestone:hover .member-name {
  color: var(--primary);
}

.theme-light .member-name {
  color: #0f172a;
}

/* Event Highlight Box */
.event-highlight-box {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 18px;
  flex: 1;
  justify-content: center;
}

/* Anniversary Pill */
.anniversary-pill {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  padding: 6px 16px;
  border-radius: 16px;
  margin-bottom: 8px;
  
}

.anniv-bday {
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.25);
}

.anniv-memorial {
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.25);
}

.anniv-number {
  font-size: 24px;
  font-weight: 800;
  line-height: 1;
}

.anniv-bday .anniv-number {
  color: #38bdf8;
}

.anniv-memorial .anniv-number {
  color: var(--primary);
}

.theme-light .anniv-bday .anniv-number {
  color: #0284c7;
}

.theme-light .anniv-memorial .anniv-number {
  color: var(--primary);
}

.anniv-label {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.85;
}

/* Milestone text */
.milestone-headline {
  font-size: 16.5px;
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 6px;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.theme-light .milestone-headline {
  color: #b45309;
}

.milestone-snippet {
  font-size: 13px;
  line-height: 1.45;
  color: var(--text-muted);
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.theme-light .milestone-snippet {
  color: #475569;
}

.event-date-subtext {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-light .event-date-subtext {
  color: #64748b;
}

/* Card Actions Row */
.card-actions-row {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: auto;
}

.btn-action-view {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 22px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  transition: all 0.25s ease;
}

.card-type-bday .btn-action-view {
  border-color: rgba(56, 189, 248, 0.35);
  color: #38bdf8;
}

.card-type-bday .btn-action-view:hover {
  background: var(--primary);
  color: #ffffff;
  border-color: transparent;
  
  transform: translateY(-2px);
}

.card-type-memorial .btn-action-view {
  border-color: rgba(168, 85, 247, 0.35);
  color: var(--primary);
}

.card-type-memorial .btn-action-view:hover {
  background: var(--primary);
  color: #ffffff;
  border-color: transparent;
  
  transform: translateY(-2px);
}

.card-type-milestone .btn-action-view {
  border-color: rgba(245, 158, 11, 0.35);
  color: var(--primary);
}

.card-type-milestone .btn-action-view:hover {
  background: var(--primary);
  color: #ffffff;
  border-color: transparent;
  
  transform: translateY(-2px);
}

.theme-light .btn-action-view {
  background: #f1f5f9;
  border-color: var(--text-muted);
  color: #334155;
}

.btn-action-timeline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: var(--primary);
  text-decoration: none;
  transition: all 0.25s ease;
}

.btn-action-timeline:hover {
  background: var(--primary);
  color: #ffffff;
  
  transform: translateY(-2px);
}

/* ================= Empty & Loader ================= */
.empty-box {
  max-width: 480px;
  margin: 40px auto !important;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  text-align: center;
}

.empty-img {
  
  opacity: 0.85;
}

.empty-title {
  color: var(--primary);
}

.theme-light .empty-title {
  color: var(--primary);
}

.empty-subtitle {
  color: var(--text-muted);
  font-size: 15px;
}

.theme-light .empty-subtitle {
  color: #64748b;
}

.loading-box {
  display: flex;
  justify-content: center;
  margin-top: 100px;
}

.spinner-border-sm {
  width: 3rem;
  height: 3rem;
  border-width: 0.25em;
  color: var(--primary);
}
</style>
