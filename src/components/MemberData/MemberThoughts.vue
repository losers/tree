<template>
  <div class="thoughts-wrapper">
    <!-- Read-only notice for demo families -->
    <div v-if="isDemoFamily" class="demo-readonly-banner">
      <i class="icofont-lock"></i>
      <span>This is a demo family. Adding or editing thoughts is disabled.</span>
    </div>

    <!-- Simple Input Form -->
    <form v-else class="thought-form-card" @submit.prevent="submitThought">
      <div class="form-field">
        <label class="field-label" for="thought-author-select">Your Name</label>
        <vSelect
          id="thought-author-select"
          v-model="selectedAuthor"
          :options="memberOptions"
          placeholder="Select your name..."
          class="thought-vselect"
          @input="onAuthorManualSelect"
        />
      </div>

      <div class="form-field">
        <label class="field-label" for="thought-text-input">Thought / Memory</label>
        <textarea
          id="thought-text-input"
          v-model="content"
          class="thought-textarea"
          rows="3"
          maxlength="2000"
          :placeholder="'Share a memory or thought about ' + personName + '...'"
        ></textarea>
      </div>

      <div v-if="formError" class="thought-error">
        <i class="icofont-warning-alt"></i>
        <span>{{ formError }}</span>
      </div>

      <div class="form-footer">
        <span class="form-hint" v-if="!viewerId">
          Select your name in the top bar to edit later
        </span>
        <span class="char-count" v-else-if="content.length > 1500">
          {{ content.length }} / 2000
        </span>
        <span v-else></span>

        <button
          type="submit"
          class="post-btn"
          :disabled="submitting || !canSubmit"
        >
          <span v-if="submitting" class="spinner-border spinner-border-sm"></span>
          <i v-else class="icofont-paper-plane"></i>
          <span>Post</span>
        </button>
      </div>
    </form>

    <!-- Loading State -->
    <div v-if="loading" class="thoughts-state">
      <div class="spinner-border spinner-border-sm"></div>
      <span>Loading thoughts...</span>
    </div>

    <!-- Load Error State -->
    <div v-else-if="loadError" class="thoughts-state is-error">
      <i class="icofont-warning-alt"></i>
      <span>{{ loadError }}</span>
      <button type="button" class="retry-btn" @click="$emit('retry')">Retry</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="thoughts.length === 0" class="thoughts-empty">
      <i class="icofont-quote-left empty-icon"></i>
      <p class="empty-title">No thoughts yet</p>
      <p class="empty-sub" v-if="isDemoFamily">No memories have been shared for this demo family yet.</p>
      <p class="empty-sub" v-else>Be the first to share a memory about {{ personName }}.</p>
    </div>

    <!-- List of Everybody's Writings -->
    <div v-else class="thoughts-list">
      <div class="list-header">
        <i class="icofont-quote-left mr-1"></i>
        <span>Shared Memories ({{ thoughts.length }})</span>
      </div>

      <div
        v-for="thought in thoughts"
        :key="thought._id"
        class="thought-card"
        :class="{ 'is-own': canEdit(thought) }"
      >
        <div class="thought-card-head">
          <div class="author-meta">
            <img
              class="author-avatar"
              :src="getAvatarUrl(thought.author_id)"
              :alt="getAuthorDisplayName(thought)"
            />
            <div class="author-text">
              <div class="author-name-row">
                <span class="author-name">{{ getAuthorDisplayName(thought) }}</span>
                <span v-if="canEdit(thought)" class="you-pill">You</span>
              </div>
              <div class="thought-time">
                {{ formatTime(thought) }}
              </div>
            </div>
          </div>

          <!-- Edit icon shown ONLY for the own writing of the selected person from the title box -->
          <button
            v-if="canEdit(thought) && editingId !== thought._id"
            type="button"
            class="thought-edit-btn"
            @click="startEdit(thought)"
            title="Edit thought"
            aria-label="Edit thought"
          >
            <i class="icofont-ui-edit"></i>
          </button>
        </div>

        <!-- Inline Edit Mode -->
        <div v-if="editingId === thought._id" class="edit-box">
          <textarea
            v-model="editContent"
            class="thought-textarea"
            rows="3"
            maxlength="2000"
            placeholder="Update your thought..."
          ></textarea>

          <div v-if="editError" class="thought-error mt-2">
            <i class="icofont-warning-alt"></i>
            <span>{{ editError }}</span>
          </div>

          <div class="edit-actions">
            <div class="delete-group">
              <button
                v-if="confirmDeleteId !== thought._id"
                type="button"
                class="btn-text-danger"
                :disabled="savingEdit"
                @click="confirmDeleteId = thought._id"
              >
                <i class="icofont-trash"></i> Delete
              </button>
              <template v-else>
                <span class="confirm-label">Delete?</span>
                <button
                  type="button"
                  class="btn-text-danger"
                  :disabled="savingEdit"
                  @click="confirmDelete(thought)"
                >
                  Yes
                </button>
                <button
                  type="button"
                  class="btn-text-muted"
                  :disabled="savingEdit"
                  @click="confirmDeleteId = null"
                >
                  No
                </button>
              </template>
            </div>

            <div class="save-group">
              <button
                type="button"
                class="btn-cancel-flat"
                :disabled="savingEdit"
                @click="cancelEdit"
              >
                Cancel
              </button>
              <button
                type="button"
                class="btn-save-flat"
                :disabled="savingEdit || !editContent.trim()"
                @click="saveEdit(thought)"
              >
                <span v-if="savingEdit" class="spinner-border spinner-border-sm"></span>
                <span v-else>Save</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Display Mode -->
        <p v-else class="thought-content">{{ thought.content }}</p>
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
import { formatRelativeTime } from "@/util/stories";

export default {
  name: "MemberThoughts",
  components: {
    vSelect,
  },
  props: {
    surname: {
      type: String,
      required: true,
    },
    personId: {
      type: String,
      required: true,
    },
    personName: {
      type: String,
      default: "this person",
    },
    thoughts: {
      type: Array,
      default: () => [],
    },
    loading: {
      type: Boolean,
      default: false,
    },
    loadError: {
      type: String,
      default: "",
    },
  },
  data() {
    return {
      selectedAuthor: null,
      authorTouchedManually: false,
      content: "",
      submitting: false,
      formError: "",
      editingId: null,
      editContent: "",
      editError: "",
      savingEdit: false,
      confirmDeleteId: null,
    };
  },
  computed: {
    memberOptions() {
      return Store.getters.getAllMembers || [];
    },
    images() {
      return Store.getters.images || {};
    },
    viewerId() {
      return Store.getters.getViewerId;
    },
    viewerMember() {
      return Store.getters.getViewerMember;
    },
    canSubmit() {
      return !this.isDemoFamily && !!(this.selectedAuthor && this.selectedAuthor.value && this.content.trim());
    },
    isDemoFamily() {
      const meta = Store.getters.getMetaData;
      const metaDoc = Array.isArray(meta) ? meta[0] : meta;
      return !!(metaDoc && metaDoc.celeb);
    },
  },
  watch: {
    viewerMember: {
      immediate: true,
      handler(val) {
        if (!this.authorTouchedManually) {
          this.selectedAuthor = val || null;
        }
      },
    },
    viewerId(newId) {
      if (this.editingId) {
        const current = this.thoughts.find((t) => t._id === this.editingId);
        if (!current || !newId || String(current.author_id) !== String(newId)) {
          this.cancelEdit();
        }
      }
    },
  },
  methods: {
    onAuthorManualSelect() {
      this.authorTouchedManually = true;
      this.formError = "";
    },
    canEdit(thought) {
      return !this.isDemoFamily && !!this.viewerId && !!thought && String(thought.author_id) === String(this.viewerId);
    },
    getAuthorDisplayName(thought) {
      if (!thought) return "Family Member";
      const match = this.memberOptions.find(
        (m) => m && String(m.value) === String(thought.author_id)
      );
      return (match && match.label) || thought.author_name || "Family Member";
    },
    getAvatarUrl(authorId) {
      const imageUrl = this.images && authorId ? this.images[authorId] : null;
      if (imageUrl) {
        if (imageUrl.startsWith("data:") || imageUrl.startsWith("http")) {
          return imageUrl;
        }
        return "data:image/png;base64, " + imageUrl;
      }
      return require("@/assets/dp.png");
    },
    formatTime(thought) {
      const created = formatRelativeTime(thought.created_at);
      if (!thought.created_at || !thought.updated_at) return created;
      const cMs = new Date(thought.created_at).getTime();
      const uMs = new Date(thought.updated_at).getTime();
      if (uMs - cMs > 2000) {
        return `${created} · edited`;
      }
      return created;
    },
    extractErrorMessage(err, fallback) {
      if (err && err.response && typeof err.response.data === "string" && err.response.data.trim()) {
        return err.response.data;
      }
      return fallback;
    },
    baseUrl() {
      return (
        ProdData.getHostURL() +
        "/tree/" +
        encodeURIComponent(this.surname) +
        "/person/" +
        encodeURIComponent(this.personId) +
        "/thoughts"
      );
    },
    submitThought() {
      if (this.isDemoFamily) return;
      this.formError = "";
      if (!this.selectedAuthor || !this.selectedAuthor.value) {
        this.formError = "Please select your name.";
        return;
      }
      const trimmed = this.content.trim();
      if (!trimmed) {
        this.formError = "Please write a thought or memory.";
        return;
      }

      this.submitting = true;
      axios
        .post(this.baseUrl(), {
          author_id: this.selectedAuthor.value,
          content: trimmed,
        })
        .then((res) => {
          this.content = "";
          this.authorTouchedManually = false;
          if (this.viewerMember) {
            this.selectedAuthor = this.viewerMember;
          }
          this.$emit("added", res.data);
        })
        .catch((err) => {
          this.formError = this.extractErrorMessage(err, "Could not save your thought. Please try again.");
        })
        .finally(() => {
          this.submitting = false;
        });
    },
    startEdit(thought) {
      if (!this.canEdit(thought)) return;
      this.editingId = thought._id;
      this.editContent = thought.content || "";
      this.editError = "";
      this.confirmDeleteId = null;
    },
    cancelEdit() {
      this.editingId = null;
      this.editContent = "";
      this.editError = "";
      this.confirmDeleteId = null;
    },
    saveEdit(thought) {
      if (this.isDemoFamily) return;
      const trimmed = this.editContent.trim();
      if (!trimmed) {
        this.editError = "Thought cannot be empty.";
        return;
      }
      this.savingEdit = true;
      this.editError = "";
      axios
        .put(this.baseUrl() + "/" + encodeURIComponent(thought._id), {
          author_id: this.viewerId,
          content: trimmed,
        })
        .then((res) => {
          this.$emit("updated", res.data);
          this.cancelEdit();
        })
        .catch((err) => {
          this.editError = this.extractErrorMessage(err, "Could not update thought. Please try again.");
        })
        .finally(() => {
          this.savingEdit = false;
        });
    },
    confirmDelete(thought) {
      if (this.isDemoFamily) return;
      this.savingEdit = true;
      this.editError = "";
      axios
        .delete(this.baseUrl() + "/" + encodeURIComponent(thought._id), {
          data: { author_id: this.viewerId },
          params: { author_id: this.viewerId },
        })
        .then(() => {
          this.$emit("deleted", thought._id);
          this.cancelEdit();
        })
        .catch((err) => {
          this.editError = this.extractErrorMessage(err, "Could not delete thought. Please try again.");
        })
        .finally(() => {
          this.savingEdit = false;
        });
    },
  },
};
</script>

<style scoped>
.thoughts-wrapper {
  padding: 0 4px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.demo-readonly-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 13px;
  text-align: left;
}

.thought-form-card {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-align: left;
}

.field-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  font-weight: 700;
  color: var(--text-muted);
  margin: 0;
}

.thought-textarea {
  width: 100%;
  resize: vertical;
  min-height: 76px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 13.5px;
  line-height: 1.45;
  padding: 9px 11px;
  outline: none;
  transition: border-color 0.15s ease;
}

.thought-textarea:focus {
  border-color: var(--primary);
}

.thought-textarea::placeholder {
  color: var(--text-subtle);
}

.thought-vselect ::v-deep .vs__dropdown-toggle {
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  padding: 3px 6px;
  min-height: 38px;
}

.thought-vselect ::v-deep .vs__selected {
  color: var(--text);
  font-size: 13.5px;
  font-weight: 500;
}

.thought-vselect ::v-deep .vs__search,
.thought-vselect ::v-deep .vs__search::placeholder {
  color: var(--text-subtle);
  font-size: 13.5px;
}

.thought-vselect ::v-deep .vs__actions svg {
  fill: var(--text-subtle);
}

.thought-vselect ::v-deep .vs__dropdown-menu {
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  color: var(--text);
  font-size: 13.5px;
}

.thought-vselect ::v-deep .vs__dropdown-option {
  color: var(--text);
  padding: 7px 12px;
}

.thought-vselect ::v-deep .vs__dropdown-option--highlight {
  background: var(--primary-soft);
  color: var(--primary);
}

.thought-error {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--danger);
  text-align: left;
}

.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.form-hint,
.char-count {
  font-size: 11.5px;
  color: var(--text-subtle);
  text-align: left;
}

.post-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border-radius: 10px;
  border: none;
  background: var(--primary);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.15s ease;
}

.post-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.thoughts-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px 12px;
  color: var(--text-subtle);
  font-size: 13px;
}

.thoughts-state.is-error {
  color: var(--danger);
  flex-direction: column;
}

.retry-btn {
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  border-radius: 8px;
  padding: 5px 12px;
  font-size: 12.5px;
  cursor: pointer;
}

.thoughts-empty {
  text-align: center;
  padding: 26px 16px;
  background: var(--surface-2);
  border: 1px dashed var(--border-strong);
  border-radius: 14px;
}

.empty-icon {
  font-size: 24px;
  color: var(--primary);
  opacity: 0.7;
}

.empty-title {
  margin: 8px 0 2px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.empty-sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-subtle);
}

.list-header {
  font-size: 11.5px;
  text-transform: uppercase;
  letter-spacing: 0.7px;
  color: var(--text-muted);
  font-weight: 700;
  display: flex;
  align-items: center;
}

.thoughts-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.thought-card {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px;
  text-align: left;
}

.thought-card.is-own {
  border-color: var(--primary-border);
}

.thought-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.author-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.author-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
  background: var(--surface);
}

.author-text {
  min-width: 0;
}

.author-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.author-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.you-pill {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
  flex-shrink: 0;
}

.thought-time {
  font-size: 11.5px;
  color: var(--text-subtle);
}

.thought-edit-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.thought-edit-btn:hover {
  background: var(--primary-soft);
  color: var(--primary);
}

.thought-content {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--text);
  white-space: pre-wrap;
  word-break: break-word;
}

.edit-box {
  display: flex;
  flex-direction: column;
}

.edit-actions {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.delete-group,
.save-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.confirm-label {
  font-size: 12px;
  color: var(--text-muted);
}

.btn-text-danger,
.btn-text-muted {
  border: none;
  background: transparent;
  padding: 4px 6px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-text-danger {
  color: var(--danger);
}

.btn-text-muted {
  color: var(--text-subtle);
}

.btn-cancel-flat {
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-muted);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-save-flat {
  border: none;
  background: var(--primary);
  color: #fff;
  border-radius: 8px;
  padding: 5px 12px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.btn-save-flat:disabled,
.btn-cancel-flat:disabled,
.btn-text-danger:disabled,
.btn-text-muted:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
