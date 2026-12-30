<template>
  <div class="editor-page">
    <!-- Loading while session/story loads -->
    <div v-if="loading" class="state-box">
      <div class="spinner-border"></div>
      <p class="mt-3 mb-0 state-sub">Preparing editor...</p>
    </div>

    <!-- View-only guard -->
    <div v-else-if="!isEditable" class="state-box">
      <i class="icofont-lock state-icon"></i>
      <h4 class="state-title">PIN required to write stories</h4>
      <p class="state-sub">
        You are currently in view-only mode. Open this family with the PIN to write or edit stories.
      </p>
      <router-link :to="{ name: 'Stories', params: { id: surname } }" class="btn-outline-flat mt-3">
        <i class="icofont-arrow-left"></i> Back to Stories
      </router-link>
    </div>

    <div v-else class="editor-shell">
      <!-- Top Bar -->
      <div class="editor-topbar">
        <router-link :to="backRoute" class="back-link">
          <i class="icofont-arrow-left"></i>
          <span>{{ isEditMode ? "Back to story" : "All stories" }}</span>
        </router-link>

        <div class="topbar-right">
          <span class="save-status" :class="{ saved: saveStatus === 'saved', dirty: saveStatus === 'dirty' }">
            <i :class="saveStatusIcon"></i>
            {{ saveStatusText }}
          </span>

          <button
            type="button"
            class="btn-outline-flat"
            @click="saveLocalNow(true)"
            :disabled="publishing"
          >
            Save Draft
          </button>

          <button
            type="button"
            class="btn-primary-flat"
            @click="publishStory"
            :disabled="publishing"
          >
            <span v-if="publishing" class="spinner-border spinner-border-sm"></span>
            <i v-else class="icofont-check"></i>
            <span>{{ isEditMode ? "Update Story" : "Publish" }}</span>
          </button>
        </div>
      </div>

      <!-- Restore Local Backup Banner (when editing a published story with unsaved local edits) -->
      <div v-if="pendingBackup" class="restore-banner">
        <div class="restore-text">
          <i class="icofont-info-circle"></i>
          <span>
            You have unsaved local edits from {{ formatRelativeTime(pendingBackup.updated_at) }}.
          </span>
        </div>
        <div class="restore-actions">
          <button type="button" class="btn-restore" @click="restoreBackup">Restore</button>
          <button type="button" class="btn-discard" @click="discardBackup">Discard</button>
        </div>
      </div>

      <!-- Validation / API Error Banner -->
      <div v-if="errorMsg" class="error-banner">
        <i class="icofont-warning-alt"></i>
        <span>{{ errorMsg }}</span>
      </div>

      <!-- Story Paper Surface -->
      <div class="paper-card">
        <input
          v-model="form.title"
          type="text"
          class="title-input"
          placeholder="Give your story a title..."
          maxlength="180"
          @input="scheduleSave"
        />

        <!-- Rich Text Editor (immediately after title for focused writing) -->
        <div class="rte-section">
          <RichTextEditor
            ref="rte"
            v-model="form.content_html"
            placeholder="Write the memory as if you're telling it around the dinner table..."
            @input="onEditorInput"
          />
        </div>

        <!-- Word Count & Discard Row -->
        <div class="editor-footer">
          <span class="word-stat">
            {{ wordCount }} {{ wordCount === 1 ? "word" : "words" }} · {{ readTime }} min read
          </span>
          <span v-if="!isEditMode" class="discard-wrap">
            <button
              v-if="hasContent && !confirmDiscard"
              type="button"
              class="btn-link-subtle"
              @click="confirmDiscard = true"
            >
              Discard draft
            </button>
            <template v-else-if="confirmDiscard">
              <span class="confirm-text">Delete local draft?</span>
              <button type="button" class="btn-link-danger" @click="discardNewDraft">Yes</button>
              <button type="button" class="btn-link-subtle" @click="confirmDiscard = false">No</button>
            </template>
          </span>
        </div>

        <!-- Compact Story Details Bar (expand only what you need) -->
        <div ref="detailsSection" class="meta-section">
          <div class="meta-chip-bar">
            <button
              type="button"
              class="meta-chip"
              :class="{ active: openMeta === 'author', 'needs-attention': !form.author_id && triedPublish }"
              @click="toggleMeta('author')"
            >
              <i class="icofont-ui-user"></i>
              <span>{{ form.author_name ? 'By ' + form.author_name : 'Select author *' }}</span>
            </button>

            <button
              type="button"
              class="meta-chip"
              :class="{ active: openMeta === 'date', filled: !!form.story_date }"
              @click="toggleMeta('date')"
            >
              <i class="icofont-ui-calendar"></i>
              <span>{{ form.story_date ? formatStoryDate(form.story_date) : 'Date' }}</span>
            </button>

            <button
              type="button"
              class="meta-chip"
              :class="{ active: openMeta === 'tags', filled: form.tagged_members.length > 0 }"
              @click="toggleMeta('tags')"
            >
              <i class="icofont-tags"></i>
              <span>{{ form.tagged_members.length ? form.tagged_members.length + ' tagged' : 'Tag people' }}</span>
            </button>

            <button
              type="button"
              class="meta-chip"
              :class="{ active: openMeta === 'mood' }"
              @click="toggleMeta('mood')"
            >
              <i :class="currentMoodMeta.icon"></i>
              <span>{{ form.mood || 'Memory' }}</span>
            </button>
          </div>

          <!-- Single Active Field Drawer -->
          <div v-if="openMeta" class="meta-expand-box">
            <div v-if="openMeta === 'author'" class="meta-expand-inner">
              <label class="meta-label">Who is writing this story? <span class="req">*</span></label>
              <vSelect
                v-model="selectedAuthorOption"
                :options="memberOptions"
                placeholder="Select family member..."
                class="dark-vselect"
                @input="onAuthorSelect"
              />
            </div>

            <div v-else-if="openMeta === 'date'" class="meta-expand-inner">
              <label class="meta-label">When did it happen? <span class="opt">(optional)</span></label>
              <div class="date-row">
                <input
                  v-model="form.story_date"
                  type="date"
                  class="meta-input"
                  @input="scheduleSave"
                />
                <button
                  v-if="form.story_date"
                  type="button"
                  class="date-clear-btn"
                  @click="clearDate"
                  title="Clear date"
                  aria-label="Clear date"
                >
                  <i class="icofont-close-line"></i>
                </button>
              </div>
            </div>

            <div v-else-if="openMeta === 'tags'" class="meta-expand-inner">
              <label class="meta-label">Tag people in this story <span class="opt">(optional)</span></label>
              <vSelect
                v-model="selectedTaggedOptions"
                :options="memberOptions"
                multiple
                placeholder="Search family members..."
                class="dark-vselect"
                @input="onTaggedChange"
              />
            </div>

            <div v-else-if="openMeta === 'mood'" class="meta-expand-inner">
              <label class="meta-label">Story type</label>
              <div class="mood-pills">
                <button
                  v-for="m in moods"
                  :key="m.id"
                  type="button"
                  class="mood-pill"
                  :class="{ active: form.mood === m.id }"
                  @click="selectMood(m.id)"
                >
                  <i :class="m.icon"></i> {{ m.label }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import ProdData from "@/data.js";
import Store from "@/store/index";
import RichTextEditor from "@/components/RichTextEditor.vue";
import {
  STORY_MOODS,
  getDraft,
  saveDraft,
  deleteDraft,
  createDraftId,
  countWords,
  computeReadTime,
  stripHtmlToText,
  formatStoryDate,
  formatRelativeTime,
  getMoodMeta,
} from "@/util/stories";

export default {
  name: "StoryEditor",
  components: {
    RichTextEditor,
    vSelect,
  },
  data() {
    return {
      loading: true,
      publishing: false,
      errorMsg: "",
      moods: STORY_MOODS,
      draftKey: "",
      pendingBackup: null,
      saveTimer: null,
      saveStatus: "idle", // idle | dirty | saved
      lastSavedAt: null,
      selectedAuthorOption: null,
      selectedTaggedOptions: [],
      openMeta: null,
      triedPublish: false,
      confirmDiscard: false,
      hydrated: false,
      form: {
        title: "",
        content_html: "",
        story_date: "",
        author_id: "",
        author_name: "",
        tagged_members: [],
        mood: "Memory",
      },
    };
  },
  computed: {
    surname() {
      return this.$route.params.id || "";
    },
    storyId() {
      return this.$route.params.storyId || null;
    },
    isEditMode() {
      return !!this.storyId;
    },
    isStoreLoading() {
      return Store.getters.getIsLoading;
    },
    isEditable() {
      return Store.getters.getIsEditable;
    },
    memberOptions() {
      return Store.getters.getAllMembers || [];
    },
    viewerMember() {
      return Store.getters.getViewerMember;
    },
    backRoute() {
      if (this.isEditMode) {
        return { name: "StoryReader", params: { id: this.surname, storyId: this.storyId } };
      }
      return { name: "Stories", params: { id: this.surname } };
    },
    wordCount() {
      return countWords(this.form.content_html);
    },
    readTime() {
      return computeReadTime(this.form.content_html);
    },
    hasContent() {
      return !!(this.form.title.trim() || stripHtmlToText(this.form.content_html));
    },
    currentMoodMeta() {
      return getMoodMeta(this.form.mood);
    },
    saveStatusIcon() {
      if (this.saveStatus === "saved") return "icofont-check-circled";
      if (this.saveStatus === "dirty") return "icofont-clock-time";
      return "icofont-save";
    },
    saveStatusText() {
      if (this.saveStatus === "saved") {
        return `Saved locally · ${formatRelativeTime(this.lastSavedAt)}`;
      }
      if (this.saveStatus === "dirty") {
        return "Saving locally...";
      }
      return "Auto-saves locally";
    },
  },
  watch: {
    isStoreLoading(loading) {
      if (!loading && !this.hydrated) {
        this.initEditor();
      }
    },
    memberOptions() {
      // Sync selected dropdown labels once member list arrives
      this.syncMemberSelections();
    },
  },
  mounted() {
    window.addEventListener("beforeunload", this.flushSave);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    if (!this.isStoreLoading) {
      this.initEditor();
    }
  },
  beforeDestroy() {
    window.removeEventListener("beforeunload", this.flushSave);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.flushSave();
  },
  methods: {
    formatStoryDate,
    formatRelativeTime,
    toggleMeta(panel) {
      this.openMeta = this.openMeta === panel ? null : panel;
    },
    async initEditor() {
      this.hydrated = true;
      if (!this.isEditable) {
        this.loading = false;
        return;
      }

      if (this.isEditMode) {
        this.draftKey = `edit:${this.storyId}`;
        await this.loadPublishedStory();
      } else {
        const qDraft = this.$route.query && this.$route.query.draft;
        this.draftKey = qDraft || createDraftId();
        const saved = qDraft ? getDraft(this.surname, qDraft) : null;
        if (saved) {
          this.applyData(saved);
          this.saveStatus = "saved";
          this.lastSavedAt = saved.updated_at;
        } else {
          // Pre-fill author from local viewer selection ("Who is viewing")
          if (this.viewerMember) {
            this.selectedAuthorOption = this.viewerMember;
            this.form.author_id = String(this.viewerMember.value);
            this.form.author_name = this.viewerMember.label;
          }
          // Pre-fill optional prompt from query
          if (this.$route.query && this.$route.query.title) {
            this.form.title = String(this.$route.query.title);
          }
          if (this.$route.query && this.$route.query.mood) {
            this.form.mood = String(this.$route.query.mood);
          }
        }
        this.loading = false;
      }
    },
    async loadPublishedStory() {
      try {
        const res = await axios.get(
          `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}/${encodeURIComponent(this.storyId)}`
        );
        const story = res.data || {};
        this.applyData(story);

        // Offer to restore local edit backup if one exists
        const backup = getDraft(this.surname, this.draftKey);
        if (backup && backup.updated_at) {
          const serverTime = story.updated_at ? new Date(story.updated_at).getTime() : 0;
          if (backup.updated_at > serverTime) {
            this.pendingBackup = backup;
          } else {
            deleteDraft(this.surname, this.draftKey);
          }
        }
      } catch (err) {
        this.errorMsg = "Could not load this story for editing.";
      } finally {
        this.loading = false;
      }
    },
    applyData(data) {
      this.form.title = data.title || "";
      this.form.content_html = data.content_html || "";
      this.form.story_date = data.story_date || "";
      this.form.author_id = data.author_id || "";
      this.form.author_name = data.author_name || "";
      this.form.tagged_members = Array.isArray(data.tagged_members)
        ? data.tagged_members.map(String)
        : [];
      this.form.mood = data.mood || "Memory";

      this.syncMemberSelections();
    },
    syncMemberSelections() {
      if (!this.memberOptions.length) return;
      if (this.form.author_id) {
        const found = this.memberOptions.find((m) => String(m.value) === String(this.form.author_id));
        if (found) {
          this.selectedAuthorOption = found;
          this.form.author_name = found.label;
        } else {
          this.selectedAuthorOption = null;
          this.form.author_id = "";
          this.form.author_name = "";
        }
      }
      if (this.form.tagged_members.length) {
        const set = new Set(this.form.tagged_members.map(String));
        this.selectedTaggedOptions = this.memberOptions.filter((m) => set.has(String(m.value)));
      }
    },
    onAuthorSelect(option) {
      if (option) {
        this.form.author_id = String(option.value);
        this.form.author_name = option.label;
      } else {
        this.form.author_id = "";
        this.form.author_name = "";
      }
      this.scheduleSave();
    },
    onTaggedChange(options) {
      this.form.tagged_members = Array.isArray(options)
        ? options.map((o) => String(o.value))
        : [];
      this.scheduleSave();
    },
    selectMood(moodId) {
      this.form.mood = moodId;
      this.openMeta = null;
      this.scheduleSave();
    },
    clearDate() {
      this.form.story_date = "";
      this.scheduleSave();
    },
    onEditorInput(html) {
      this.form.content_html = html;
      this.scheduleSave();
    },
    scheduleSave() {
      if (!this.isEditable || !this.draftKey) return;
      this.saveStatus = "dirty";
      if (this.saveTimer) clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => {
        this.saveLocalNow(false);
      }, 320);
    },
    saveLocalNow(showImmediate) {
      if (!this.isEditable || !this.draftKey || this.publishing) return;
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      if (this.$refs.rte) {
        this.form.content_html = this.$refs.rte.getHtml();
      }
      // Don't save completely blank new drafts unless user explicitly tapped Save Draft
      const hasAnyData =
        this.form.title.trim() ||
        stripHtmlToText(this.form.content_html) ||
        this.form.story_date ||
        this.form.tagged_members.length > 0;
      if (!hasAnyData && !showImmediate) {
        this.saveStatus = "idle";
        return;
      }
      const ok = saveDraft(this.surname, this.draftKey, {
        ...this.form,
        story_id: this.storyId,
      });
      if (ok) {
        this.saveStatus = "saved";
        this.lastSavedAt = Date.now();
        // Keep URL updated with draft key for new stories so refresh restores automatically
        if (!this.isEditMode && this.$route.query.draft !== this.draftKey) {
          this.$router
            .replace({
              name: "StoryNew",
              params: { id: this.surname },
              query: { draft: this.draftKey },
            })
            .catch(() => {});
        }
      }
    },
    flushSave() {
      if (this.saveStatus === "dirty" && !this.publishing) {
        this.saveLocalNow(false);
      }
    },
    onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        this.flushSave();
      }
    },
    restoreBackup() {
      if (!this.pendingBackup) return;
      this.applyData(this.pendingBackup);
      this.pendingBackup = null;
      this.saveStatus = "saved";
      this.lastSavedAt = Date.now();
    },
    discardBackup() {
      deleteDraft(this.surname, this.draftKey);
      this.pendingBackup = null;
      this.saveStatus = "idle";
    },
    discardNewDraft() {
      if (this.saveTimer) clearTimeout(this.saveTimer);
      deleteDraft(this.surname, this.draftKey);
      this.publishing = true; // prevent beforeDestroy re-save
      this.$router.push({ name: "Stories", params: { id: this.surname } });
    },
    async publishStory() {
      this.errorMsg = "";
      if (this.$refs.rte) {
        this.form.content_html = this.$refs.rte.flush();
      }

      const title = (this.form.title || "").trim();
      const authorName = (this.form.author_name || "").trim();
      const plain = stripHtmlToText(this.form.content_html);

      if (!title) {
        this.errorMsg = "Please add a title for your story.";
        return;
      }
      if (!plain) {
        this.errorMsg = "Please write your story before publishing.";
        return;
      }
      if (!this.form.author_id || !authorName) {
        this.triedPublish = true;
        this.openMeta = "author";
        this.errorMsg = "Please select which family member is writing this story.";
        this.$nextTick(() => {
          if (this.$refs.detailsSection && this.$refs.detailsSection.scrollIntoView) {
            this.$refs.detailsSection.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        });
        return;
      }

      this.publishing = true;
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }

      const payload = {
        title,
        content_html: this.form.content_html,
        story_date: this.form.story_date || "",
        author_id: this.form.author_id || "",
        author_name: authorName,
        tagged_members: this.form.tagged_members || [],
        mood: this.form.mood || "Memory",
      };

      try {
        let saved;
        if (this.isEditMode) {
          const res = await axios.put(
            `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}/${encodeURIComponent(this.storyId)}`,
            payload
          );
          saved = res.data;
        } else {
          const res = await axios.post(
            `${ProdData.getHostURL()}/stories/${encodeURIComponent(this.surname)}`,
            payload
          );
          saved = res.data;
        }

        // Remove local draft once safely published
        deleteDraft(this.surname, this.draftKey);

        this.$router.replace({
          name: "StoryReader",
          params: { id: this.surname, storyId: saved._id },
        });
      } catch (err) {
        this.publishing = false;
        this.saveLocalNow(false);
        this.errorMsg =
          (err.response && typeof err.response.data === "string" && err.response.data) ||
          "Could not save your story. Your draft is safely stored on this device.";
      }
    },
  },
};
</script>

<style scoped>
.editor-page {
  max-width: 820px;
  margin: 0 auto;
  padding: 0 16px 64px;
}

.editor-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 0 16px;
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

.topbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.save-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-subtle);
  padding: 4px 8px;
}
.save-status.saved {
  color: var(--primary);
}

.btn-primary-flat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border-radius: 8px;
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary-flat:hover:not(:disabled) {
  background: var(--primary-hover);
}
.btn-primary-flat:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn-outline-flat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text) !important;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}
.btn-outline-flat:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary) !important;
  text-decoration: none;
}

.restore-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  font-size: 13px;
  color: var(--text);
}
.restore-text {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.restore-actions {
  display: flex;
  gap: 8px;
}
.btn-restore {
  padding: 4px 12px;
  border-radius: 6px;
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.btn-discard {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 12.5px;
  cursor: pointer;
}

.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 13.5px;
  font-weight: 500;
}

/* Paper Surface */
.paper-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 24px;
}

.title-input {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 28px;
  font-weight: 800;
  line-height: 1.25;
  padding: 4px 0 16px;
  margin-bottom: 4px;
  outline: none;
}
.title-input::placeholder {
  color: var(--text-subtle);
}

.meta-section {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}

.meta-chip-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}
.meta-chip:hover {
  border-color: var(--primary);
  color: var(--text);
}
.meta-chip.filled {
  color: var(--text);
  background: var(--surface-2);
}
.meta-chip.active {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary);
}
.meta-chip.needs-attention {
  border-color: var(--danger);
  color: var(--danger);
}

.meta-expand-box {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.meta-expand-inner {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.meta-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  margin: 0;
}
.req {
  color: var(--danger);
}
.opt {
  font-weight: 400;
  color: var(--text-subtle);
}

.date-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta-input {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  padding: 7px 11px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13.5px;
  outline: none;
}
.meta-input:focus {
  border-color: var(--primary);
}

.date-clear-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.date-clear-btn:hover {
  border-color: var(--danger);
  color: var(--danger);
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

.rte-section {
  margin-top: 6px;
}

.editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
  font-size: 12.5px;
  color: var(--text-subtle);
}

.discard-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.confirm-text {
  color: var(--text-muted);
}

.btn-link-subtle {
  border: none;
  background: transparent;
  color: var(--text-subtle);
  font-size: 12.5px;
  cursor: pointer;
  padding: 0;
}
.btn-link-subtle:hover {
  color: var(--text);
  text-decoration: underline;
}

.btn-link-danger {
  border: none;
  background: transparent;
  color: var(--danger);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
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
  .paper-card {
    padding: 16px;
  }
  .title-input {
    font-size: 22px;
  }
  .meta-grid {
    grid-template-columns: 1fr;
  }
}
</style>
