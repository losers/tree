<template>
  <div class="stories-page">
    <!-- Top Header -->
    <div class="stories-header">
      <h2 class="page-title">Stories</h2>
      <div class="header-actions">
        <button
          v-if="!loading && stories.length > 0"
          type="button"
          class="btn-outline-flat"
          :class="{ 'is-active': showFilters || activeFilterCount > 0 }"
          @click="showFilters = !showFilters"
          title="Filter stories"
        >
          <i class="icofont-filter"></i>
          <span>Filter<template v-if="activeFilterCount > 0"> ({{ activeFilterCount }})</template></span>
        </button>
        <ShareButton
          type="stories"
          label="Family Stories"
          message="Read our family stories on Bloodline (view only, no PIN needed):"
          iconOnly
          buttonTitle="Share stories"
        />
        <router-link
          v-if="isEditable"
          :to="{ name: 'StoryNew', params: { id: surname } }"
          class="btn-primary-flat"
        >
          <i class="icofont-pen-alt-2"></i>
          <span>Write</span>
        </router-link>
      </div>
    </div>

    <!-- Local Unpublished Drafts Shelf -->
    <section v-if="isEditable && drafts.length > 0" class="drafts-section">
      <div class="section-label-row">
        <span class="section-label">
          <i class="icofont-save"></i> Saved Drafts (only on this device)
        </span>
      </div>
      <div class="drafts-grid">
        <div v-for="draft in drafts" :key="draft.draftKey" class="draft-card">
          <div class="draft-top">
            <span class="draft-badge">Local Draft</span>
            <span class="draft-time">{{ formatRelativeTime(draft.updated_at) }}</span>
          </div>
          <h4 class="draft-title">{{ draft.title || "Untitled story" }}</h4>
          <p class="draft-meta">
            {{ countWords(draft.content_html) }} words
            <span v-if="draft.author_name"> · by {{ draft.author_name }}</span>
          </p>
          <div class="draft-actions">
            <router-link
              :to="{ name: 'StoryNew', params: { id: surname }, query: { draft: draft.draftKey } }"
              class="btn-draft-continue"
            >
              Continue writing
            </router-link>
            <button
              type="button"
              class="btn-draft-delete"
              @click="removeDraft(draft.draftKey)"
              title="Delete local draft"
              aria-label="Delete draft"
            >
              <i class="icofont-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Filters Bar (hidden by default for a simple homepage) -->
    <section v-if="!loading && stories.length > 0 && showFilters" class="filters-card">
      <div class="filters-top-row">
        <div class="search-wrap">
          <i class="icofont-search-2 search-icon"></i>
          <input
            v-model="search"
            type="text"
            class="search-input"
            placeholder="Search stories, authors..."
          />
          <button
            v-if="search"
            type="button"
            class="search-clear"
            @click="search = ''"
            aria-label="Clear search"
          >
            <i class="icofont-close-line"></i>
          </button>
        </div>

        <div class="member-filter-wrap">
          <vSelect
            v-model="filterMember"
            :options="memberOptions"
            placeholder="Filter by person..."
            class="dark-vselect"
          />
        </div>

        <button
          v-if="viewerMember"
          type="button"
          class="chip-btn"
          :class="{ active: isFilteringViewer }"
          @click="toggleViewerFilter"
        >
          <i class="icofont-ui-user"></i> About you
        </button>
      </div>

      <div class="mood-pills">
        <button
          type="button"
          class="mood-pill"
          :class="{ active: activeMood === 'All' }"
          @click="activeMood = 'All'"
        >
          All
        </button>
        <button
          v-for="m in moods"
          :key="m.id"
          type="button"
          class="mood-pill"
          :class="{ active: activeMood === m.id }"
          @click="activeMood = m.id"
        >
          <i :class="m.icon"></i> {{ m.label }}
        </button>
      </div>
    </section>

    <!-- Loading -->
    <div v-if="loading" class="state-box">
      <div class="spinner-border"></div>
      <p class="mt-3 mb-0 state-sub">Loading family stories...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="state-box">
      <i class="icofont-warning-alt state-icon danger"></i>
      <h4 class="state-title">Could not load stories</h4>
      <p class="state-sub">{{ error }}</p>
      <button type="button" class="btn-outline-flat mt-3" @click="fetchStories">Try again</button>
    </div>

    <!-- Empty State with Creative Story Prompts -->
    <div v-else-if="stories.length === 0" class="empty-card">
      <div class="empty-icon-wrap">
        <i class="icofont-read-book"></i>
      </div>
      <h3 class="empty-title">Your family storybook starts here</h3>
      <p class="empty-sub">
        Capture funny moments, childhood memories, traditions, and stories for future generations.
      </p>

      <div v-if="isEditable" class="prompts-wrap">
        <p class="prompts-label">Need an idea? Start with one of these:</p>
        <div class="prompts-list">
          <button
            v-for="prompt in prompts"
            :key="prompt.title"
            type="button"
            class="prompt-chip"
            @click="startFromPrompt(prompt)"
          >
            <i class="icofont-pen-nib"></i> {{ prompt.title }}
          </button>
        </div>
        <router-link
          :to="{ name: 'StoryNew', params: { id: surname } }"
          class="btn-primary-flat mt-3"
        >
          <i class="icofont-plus"></i> Write from scratch
        </router-link>
      </div>
    </div>

    <!-- No Match State -->
    <div v-else-if="filteredStories.length === 0" class="state-box">
      <i class="icofont-search-2 state-icon"></i>
      <h4 class="state-title">No matching stories</h4>
      <p class="state-sub">Try clearing your search or filters.</p>
      <button type="button" class="btn-outline-flat mt-3" @click="resetFilters">Reset filters</button>
    </div>

    <!-- Published Stories Grid -->
    <div v-else class="stories-grid">
      <article
        v-for="story in filteredStories"
        :key="story._id"
        class="story-card"
        @click="openStory(story._id)"
      >
        <div class="story-card-top">
          <span class="mood-badge">
            <i :class="getMoodMeta(story.mood).icon"></i>
            {{ story.mood || "Memory" }}
          </span>
          <span v-if="story.story_date" class="story-date">
            <i class="icofont-ui-calendar"></i>
            {{ formatStoryDate(story.story_date) }}
          </span>
        </div>

        <h3 class="story-title">{{ story.title }}</h3>
        <p class="story-excerpt">{{ story.excerpt }}</p>

        <div v-if="story.tagged_members && story.tagged_members.length" class="tagged-strip">
          <div class="avatar-stack">
            <img
              v-for="id in story.tagged_members.slice(0, 4)"
              :key="id"
              :src="getMemberImg(id)"
              :alt="getMemberName(id)"
              :title="getMemberName(id)"
              class="stack-avatar"
            />
            <span v-if="story.tagged_members.length > 4" class="stack-more">
              +{{ story.tagged_members.length - 4 }}
            </span>
          </div>
          <span class="tagged-caption">
            {{ formatTaggedSummary(story.tagged_members) }}
          </span>
        </div>

        <div class="story-card-footer">
          <div class="author-meta">
            <img
              v-if="story.author_id"
              :src="getMemberImg(story.author_id)"
              :alt="story.author_name"
              class="author-avatar"
            />
            <span v-else class="author-initial">{{ getInitial(story.author_name) }}</span>
            <div class="author-text">
              <span class="author-name">{{ story.author_name }}</span>
              <span class="read-meta">
                {{ story.read_time || 1 }} min read · {{ formatRelativeTime(story.updated_at || story.created_at) }}
              </span>
            </div>
          </div>

          <span class="share-stop" @click.stop>
            <ShareButton
              type="story"
              :params="{ storyId: story._id }"
              :label="story.title"
              :message="`Read '${story.title}' by ${story.author_name} in our family stories:`"
              iconOnly
              buttonTitle="Share story"
            />
          </span>
        </div>
      </article>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import ProdData from "@/data.js";
import Store from "@/store/index";
import ShareButton from "@/components/ShareButton.vue";
import {
  STORY_MOODS,
  STORY_PROMPTS,
  listNewDrafts,
  deleteDraft,
  countWords,
  formatStoryDate,
  formatRelativeTime,
  getMoodMeta,
} from "@/util/stories";

export default {
  name: "Stories",
  components: {
    ShareButton,
    vSelect,
  },
  data() {
    return {
      loading: true,
      error: "",
      stories: [],
      drafts: [],
      search: "",
      activeMood: "All",
      filterMember: null,
      showFilters: false,
      moods: STORY_MOODS,
      prompts: STORY_PROMPTS,
    };
  },
  computed: {
    surname() {
      return this.$route.params.id || "";
    },
    isEditable() {
      return Store.getters.getIsEditable;
    },
    memberOptions() {
      return Store.getters.getAllMembers || [];
    },
    memberMap() {
      const map = {};
      for (const m of this.memberOptions) {
        if (m && m.value !== undefined) {
          map[String(m.value)] = m.label;
        }
      }
      return map;
    },
    images() {
      return Store.getters.images || {};
    },
    viewerMember() {
      return Store.getters.getViewerMember;
    },
    isFilteringViewer() {
      return (
        !!this.viewerMember &&
        !!this.filterMember &&
        String(this.filterMember.value) === String(this.viewerMember.value)
      );
    },
    activeFilterCount() {
      let count = 0;
      if ((this.search || "").trim()) count++;
      if (this.activeMood !== "All") count++;
      if (this.filterMember) count++;
      return count;
    },
    filteredStories() {
      const q = (this.search || "").trim().toLowerCase();
      return this.stories.filter((s) => {
        if (this.activeMood !== "All" && (s.mood || "Memory") !== this.activeMood) {
          return false;
        }
        if (this.filterMember) {
          const mid = String(this.filterMember.value);
          const inTagged = Array.isArray(s.tagged_members) && s.tagged_members.map(String).includes(mid);
          const isAuthor = s.author_id && String(s.author_id) === mid;
          if (!inTagged && !isAuthor) return false;
        }
        if (q) {
          const hay = `${s.title} ${s.excerpt} ${s.author_name} ${s.mood}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },
  },
  watch: {
    surname() {
      this.refreshDrafts();
      this.fetchStories();
    },
  },
  mounted() {
    this.refreshDrafts();
    this.fetchStories();
  },
  methods: {
    countWords,
    formatStoryDate,
    formatRelativeTime,
    getMoodMeta,
    refreshDrafts() {
      this.drafts = listNewDrafts(this.surname);
    },
    removeDraft(draftKey) {
      deleteDraft(this.surname, draftKey);
      this.refreshDrafts();
    },
    async fetchStories() {
      if (!this.surname) return;
      this.loading = true;
      this.error = "";
      try {
        const res = await axios.get(
          `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}`
        );
        this.stories = Array.isArray(res.data) ? res.data : [];
      } catch (err) {
        this.error =
          (err.response && typeof err.response.data === "string" && err.response.data) ||
          "Please try again in a moment.";
      } finally {
        this.loading = false;
      }
    },
    openStory(storyId) {
      this.$router.push({
        name: "StoryReader",
        params: { id: this.surname, storyId },
      });
    },
    startFromPrompt(prompt) {
      this.$router.push({
        name: "StoryNew",
        params: { id: this.surname },
        query: { title: prompt.title, mood: prompt.mood },
      });
    },
    toggleViewerFilter() {
      if (!this.viewerMember) return;
      if (this.isFilteringViewer) {
        this.filterMember = null;
      } else {
        this.filterMember = this.viewerMember;
      }
    },
    resetFilters() {
      this.search = "";
      this.activeMood = "All";
      this.filterMember = null;
    },
    getMemberImg(id) {
      const imageUrl = this.images && this.images[id];
      if (imageUrl) {
        if (imageUrl.startsWith("data:") || imageUrl.startsWith("http")) {
          return imageUrl;
        }
        return "data:image/png;base64, " + imageUrl;
      }
      return require("@/assets/dp.png");
    },
    getMemberName(id) {
      return this.memberMap[String(id)] || "Family Member";
    },
    formatTaggedSummary(ids) {
      if (!ids || !ids.length) return "";
      const names = ids.slice(0, 2).map((id) => this.getMemberName(id));
      if (ids.length === 1) return names[0];
      if (ids.length === 2) return `${names[0]} & ${names[1]}`;
      return `${names[0]}, ${names[1]} +${ids.length - 2}`;
    },
    getInitial(name) {
      const clean = String(name || "F").trim();
      return clean ? clean.charAt(0).toUpperCase() : "F";
    },
  },
};
</script>

<style scoped>
.stories-page {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 16px 48px;
}

.stories-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 0 18px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
}

.page-sub {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--text-subtle);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-primary-flat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #ffffff !important;
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.btn-primary-flat:hover {
  background: var(--primary-hover);
  border-color: var(--primary-hover);
  text-decoration: none;
}

.btn-outline-flat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.btn-outline-flat:hover,
.btn-outline-flat.is-active {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}

/* Drafts */
.drafts-section {
  margin-bottom: 20px;
}

.section-label-row {
  margin-bottom: 10px;
}

.section-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
}

.drafts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.draft-card {
  background: var(--surface);
  border: 1px dashed var(--border-strong);
  border-radius: 10px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.draft-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.draft-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.draft-time {
  font-size: 11.5px;
  color: var(--text-subtle);
}

.draft-title {
  margin: 2px 0 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.draft-meta {
  margin: 0;
  font-size: 12px;
  color: var(--text-subtle);
}

.draft-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.btn-draft-continue {
  flex: 1;
  text-align: center;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  color: var(--text) !important;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
}
.btn-draft-continue:hover {
  border-color: var(--primary);
  color: var(--primary) !important;
  text-decoration: none;
}

.btn-draft-delete {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-draft-delete:hover {
  border-color: var(--danger);
  color: var(--danger);
  background: var(--danger-soft);
}

/* Filters */
.filters-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filters-top-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.search-wrap {
  position: relative;
  flex: 1 1 220px;
  min-width: 180px;
}

.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-subtle);
  font-size: 14px;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 7px 32px 7px 32px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13.5px;
  outline: none;
}
.search-input:focus {
  border-color: var(--primary);
}

.search-clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--text-subtle);
  cursor: pointer;
}

.member-filter-wrap {
  flex: 0 1 220px;
  min-width: 180px;
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.chip-btn.active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.mood-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mood-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}
.mood-pill:hover {
  border-color: var(--primary);
  color: var(--text);
}
.mood-pill.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #ffffff;
}

/* Stories Grid */
.stories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 16px;
}

.story-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  cursor: pointer;
  transition: border-color 0.15s ease;
}
.story-card:hover {
  border-color: var(--primary);
}

.story-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.mood-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 6px;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.story-date {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-subtle);
}

.story-title {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text);
}

.story-excerpt {
  margin: 0 0 14px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.tagged-strip {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.avatar-stack {
  display: flex;
  align-items: center;
}

.stack-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--surface);
  margin-left: -8px;
  background: var(--surface-2);
}
.stack-avatar:first-child {
  margin-left: 0;
}

.stack-more {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 2px solid var(--surface);
  color: var(--text-muted);
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: -8px;
}

.tagged-caption {
  font-size: 12px;
  color: var(--text-subtle);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.story-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.author-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.author-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--border-strong);
  flex-shrink: 0;
}

.author-initial {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.author-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.author-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.read-meta {
  font-size: 11.5px;
  color: var(--text-subtle);
}

/* States & Empty */
.state-box,
.empty-card {
  max-width: 620px;
  margin: 36px auto;
  padding: 40px 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  text-align: center;
}

.state-icon {
  font-size: 36px;
  color: var(--text-subtle);
}
.state-icon.danger {
  color: var(--danger);
}

.state-title {
  margin: 12px 0 6px;
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}

.state-sub {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted);
}

.empty-icon-wrap {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  font-size: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
}

.empty-title {
  margin: 0 0 8px;
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
}

.empty-sub {
  margin: 0 auto 22px;
  max-width: 440px;
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.5;
}

.prompts-wrap {
  border-top: 1px solid var(--border);
  padding-top: 18px;
}

.prompts-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-subtle);
  margin: 0 0 12px;
}

.prompts-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.prompt-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.prompt-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.prompt-chip.small {
  padding: 5px 11px;
  font-size: 12.5px;
}

.bottom-prompts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

.bottom-prompts-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-subtle);
}

@media (max-width: 640px) {
  .stories-grid {
    grid-template-columns: 1fr;
  }
  .member-filter-wrap {
    flex: 1 1 100%;
  }
}
</style>
