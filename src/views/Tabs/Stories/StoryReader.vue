<template>
  <div class="reader-page">
    <!-- Loading -->
    <div v-if="loading" class="state-box">
      <div class="spinner-border"></div>
      <p class="mt-3 mb-0 state-sub">Opening story...</p>
    </div>

    <!-- Error / Not Found -->
    <div v-else-if="error || !story" class="state-box">
      <i class="icofont-read-book state-icon"></i>
      <h4 class="state-title">Story not found</h4>
      <p class="state-sub">{{ error || "This story may have been deleted." }}</p>
      <router-link :to="{ name: 'Stories', params: { id: surname } }" class="btn-outline-flat mt-3">
        <i class="icofont-arrow-left"></i> Back to Stories
      </router-link>
    </div>

    <!-- Reading Layout -->
    <article v-else class="reader-shell">
      <div class="reader-topbar">
        <router-link :to="{ name: 'Stories', params: { id: surname } }" class="back-link">
          <i class="icofont-arrow-left"></i>
          <span>All stories</span>
        </router-link>

        <div class="reader-actions">
          <ShareButton
            type="story"
            :params="{ storyId: story._id }"
            :label="story.title"
            :message="`Read '${story.title}' by ${story.author_name} in our family stories:`"
            compact
          />
          <router-link
            v-if="isEditable"
            :to="{ name: 'StoryEdit', params: { id: surname, storyId: story._id } }"
            class="btn-outline-flat"
          >
            <i class="icofont-ui-edit"></i>
            <span>Edit</span>
          </router-link>

          <template v-if="isEditable">
            <button
              v-if="!confirmDelete"
              type="button"
              class="btn-icon-danger"
              @click="confirmDelete = true"
              title="Delete story"
              aria-label="Delete story"
            >
              <i class="icofont-trash"></i>
            </button>
            <div v-else class="delete-confirm-pill">
              <span>Delete?</span>
              <button type="button" class="confirm-yes" @click="deleteStory" :disabled="deleting">
                {{ deleting ? "..." : "Yes" }}
              </button>
              <button type="button" class="confirm-no" @click="confirmDelete = false">No</button>
            </div>
          </template>
        </div>
      </div>

      <div class="story-paper">
        <div class="story-meta-top">
          <span class="mood-badge">
            <i :class="getMoodMeta(story.mood).icon"></i>
            {{ story.mood || "Memory" }}
          </span>
          <span v-if="story.story_date" class="story-date">
            <i class="icofont-ui-calendar"></i>
            {{ formatStoryDate(story.story_date) }}
          </span>
        </div>

        <h1 class="story-headline">{{ story.title }}</h1>

        <div class="author-bar">
          <img
            v-if="story.author_id"
            :src="getMemberImg(story.author_id)"
            :alt="story.author_name"
            class="author-avatar clickable"
            @click="openMember(story.author_id)"
          />
          <span v-else class="author-initial">{{ getInitial(story.author_name) }}</span>

          <div class="author-info">
            <div class="author-line">
              Written by
              <strong
                :class="{ 'clickable-name': !!story.author_id }"
                @click="story.author_id && openMember(story.author_id)"
              >
                {{ story.author_name }}
              </strong>
            </div>
            <div class="time-line">
              {{ story.read_time || 1 }} min read · Updated {{ formatRelativeTime(story.updated_at || story.created_at) }}
            </div>
          </div>
        </div>

        <div class="story-body" v-html="safeHtml"></div>

        <!-- Tagged People -->
        <section v-if="story.tagged_members && story.tagged_members.length" class="tagged-section">
          <h4 class="tagged-heading">
            <i class="icofont-tags"></i> People in this story
          </h4>
          <div class="tagged-list">
            <button
              v-for="mid in story.tagged_members"
              :key="mid"
              type="button"
              class="tagged-chip"
              @click="openMember(mid)"
            >
              <img :src="getMemberImg(mid)" :alt="getMemberName(mid)" class="tagged-chip-avatar" />
              <span>{{ getMemberName(mid) }}</span>
            </button>
          </div>
        </section>
      </div>

      <!-- Subtle CTA for editors -->
      <div v-if="isEditable" class="next-prompt">
        <span>Have another memory to add?</span>
        <router-link :to="{ name: 'StoryNew', params: { id: surname } }" class="next-link">
          <i class="icofont-pen-alt-2"></i> Write a story
        </router-link>
      </div>
    </article>

    <!-- Existing Member Profile Drawer -->
    <MemberData
      v-if="selectedMemberId"
      :key="selectedMemberId"
      :member-id="selectedMemberId"
      @close="selectedMemberId = null"
    />
  </div>
</template>

<script>
import axios from "axios";
import ProdData from "@/data.js";
import Store from "@/store/index";
import ShareButton from "@/components/ShareButton.vue";
import MemberData from "@/components/MemberData/MemberData.vue";
import {
  sanitizeStoryHtml,
  formatStoryDate,
  formatRelativeTime,
  getMoodMeta,
} from "@/util/stories";

export default {
  name: "StoryReader",
  components: {
    ShareButton,
    MemberData,
  },
  data() {
    return {
      loading: true,
      error: "",
      story: null,
      confirmDelete: false,
      deleting: false,
      selectedMemberId: null,
    };
  },
  computed: {
    surname() {
      return this.$route.params.id || "";
    },
    storyId() {
      return this.$route.params.storyId || "";
    },
    isEditable() {
      return Store.getters.getIsEditable;
    },
    images() {
      return Store.getters.images || {};
    },
    memberMap() {
      const map = {};
      for (const m of Store.getters.getAllMembers || []) {
        if (m && m.value !== undefined) {
          map[String(m.value)] = m.label;
        }
      }
      return map;
    },
    safeHtml() {
      return this.story ? sanitizeStoryHtml(this.story.content_html) : "";
    },
  },
  watch: {
    storyId() {
      this.confirmDelete = false;
      this.fetchStory();
    },
  },
  mounted() {
    this.fetchStory();
  },
  methods: {
    formatStoryDate,
    formatRelativeTime,
    getMoodMeta,
    async fetchStory() {
      if (!this.surname || !this.storyId) return;
      this.loading = true;
      this.error = "";
      try {
        const res = await axios.get(
          `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}/${encodeURIComponent(this.storyId)}`
        );
        this.story = res.data || null;
      } catch (err) {
        this.story = null;
        this.error =
          (err.response && typeof err.response.data === "string" && err.response.data) ||
          "Could not load this story.";
      } finally {
        this.loading = false;
      }
    },
    async deleteStory() {
      if (!this.story) return;
      this.deleting = true;
      try {
        await axios.delete(
          `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}/${encodeURIComponent(this.story._id)}`
        );
        this.$router.replace({ name: "Stories", params: { id: this.surname } });
      } catch (err) {
        this.deleting = false;
        this.confirmDelete = false;
        this.error = "Could not delete this story. Please try again.";
      }
    },
    openMember(memberId) {
      if (!memberId) return;
      this.selectedMemberId = String(memberId);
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
    getInitial(name) {
      const clean = String(name || "F").trim();
      return clean ? clean.charAt(0).toUpperCase() : "F";
    },
  },
};
</script>

<style scoped>
.reader-page {
  max-width: 780px;
  margin: 0 auto;
  padding: 0 16px 64px;
}

.reader-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 0 18px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-muted) !important;
  text-decoration: none;
}
.back-link:hover {
  color: var(--primary) !important;
  text-decoration: none;
}

.reader-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.btn-outline-flat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text) !important;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}
.btn-outline-flat:hover {
  border-color: var(--primary);
  color: var(--primary) !important;
  text-decoration: none;
}

.btn-icon-danger {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-icon-danger:hover {
  border-color: var(--danger);
  color: var(--danger);
  background: var(--danger-soft);
}

.delete-confirm-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  font-size: 12.5px;
  color: var(--danger);
  font-weight: 600;
}
.confirm-yes,
.confirm-no {
  border: none;
  background: transparent;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  padding: 2px 4px;
}
.confirm-yes {
  color: var(--danger);
}
.confirm-no {
  color: var(--text-muted);
}

/* Paper */
.story-paper {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 36px 40px;
}

.story-meta-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.mood-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.story-date {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--text-subtle);
}

.story-headline {
  margin: 0 0 20px;
  font-size: 32px;
  font-weight: 800;
  line-height: 1.22;
  color: var(--text);
  word-wrap: break-word;
}

.author-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 22px;
  margin-bottom: 26px;
  border-bottom: 1px solid var(--border);
}

.author-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--border-strong);
  flex-shrink: 0;
}
.author-avatar.clickable {
  cursor: pointer;
}

.author-initial {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  color: var(--text);
  font-size: 16px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.author-line {
  font-size: 14px;
  color: var(--text-muted);
}
.author-line strong {
  color: var(--text);
}
.clickable-name {
  cursor: pointer;
}
.clickable-name:hover {
  color: var(--primary);
  text-decoration: underline;
}

.time-line {
  font-size: 12.5px;
  color: var(--text-subtle);
  margin-top: 2px;
}

/* Rich Content */
.story-body {
  font-size: 17px;
  line-height: 1.8;
  color: var(--text);
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.story-body ::v-deep p {
  margin: 0 0 14px;
}
.story-body ::v-deep h2,
.story-body ::v-deep h3 {
  margin: 24px 0 10px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text);
}
.story-body ::v-deep h2 {
  font-size: 22px;
}
.story-body ::v-deep h3 {
  font-size: 19px;
}
.story-body ::v-deep blockquote {
  margin: 18px 0;
  padding: 10px 18px;
  border-left: 3px solid var(--primary);
  background: var(--surface-2);
  border-radius: 0 8px 8px 0;
  color: var(--text-muted);
  font-style: italic;
}
.story-body ::v-deep ul,
.story-body ::v-deep ol {
  margin: 10px 0 16px;
  padding-left: 24px;
}
.story-body ::v-deep li {
  margin-bottom: 5px;
}
.story-body ::v-deep a {
  color: var(--primary);
  text-decoration: underline;
}

/* Tagged Section */
.tagged-section {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.tagged-heading {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tagged-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tagged-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px 5px 6px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.tagged-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.tagged-chip-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}

.next-prompt {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
  font-size: 13.5px;
  color: var(--text-subtle);
}

.next-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
  color: var(--primary) !important;
  text-decoration: none;
}
.next-link:hover {
  text-decoration: underline;
}

.state-box {
  max-width: 520px;
  margin: 48px auto;
  padding: 36px 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  text-align: center;
}
.state-icon {
  font-size: 36px;
  color: var(--text-subtle);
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

@media (max-width: 640px) {
  .story-paper {
    padding: 22px 18px;
  }
  .story-headline {
    font-size: 24px;
  }
  .story-body {
    font-size: 16px;
  }
}
</style>
