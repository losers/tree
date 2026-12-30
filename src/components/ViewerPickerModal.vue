<template>
  <div class="viewer-modal-overlay" @click.self="$emit('close')">
    <div class="viewer-modal-card" role="dialog" aria-modal="true" aria-labelledby="viewer-modal-title">
      <div class="viewer-modal-header">
        <div>
          <h4 id="viewer-modal-title" class="viewer-modal-title">Who are you?</h4>
          <p class="viewer-modal-sub">Optional · Saved only in this browser</p>
        </div>
        <button type="button" class="viewer-close-btn" @click="$emit('close')" aria-label="Close">
          <i class="icofont-close-line"></i>
        </button>
      </div>

      <div class="viewer-search-wrap">
        <i class="icofont-search-2 viewer-search-icon"></i>
        <input
          ref="searchInput"
          v-model="query"
          type="text"
          class="viewer-search-input"
          placeholder="Search your name..."
          aria-label="Search family members"
        />
        <button
          v-if="query"
          type="button"
          class="viewer-search-clear"
          @click="query = ''"
          aria-label="Clear search"
        >
          <i class="icofont-close-line"></i>
        </button>
      </div>

      <div class="viewer-list">
        <div v-if="filteredMembers.length === 0" class="viewer-empty">
          No family member matches "{{ query }}"
        </div>

        <button
          v-for="member in filteredMembers"
          :key="member.value"
          type="button"
          class="viewer-row"
          :class="{ 'is-selected': isSelected(member.value) }"
          @click="selectMember(member)"
        >
          <img
            class="viewer-row-avatar"
            :src="getImgUrl(member.value)"
            :alt="member.label"
          />
          <span class="viewer-row-name">{{ member.label }}</span>
          <span v-if="isSelected(member.value)" class="viewer-you-badge">
            <i class="icofont-check"></i> You
          </span>
        </button>
      </div>

      <div v-if="viewerId" class="viewer-modal-footer">
        <button type="button" class="viewer-clear-btn" @click="clearSelection">
          Clear selection
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import Store from "@/store/index";

export default {
  name: "ViewerPickerModal",
  props: {
    surname: {
      type: String,
      required: true,
    },
  },
  data() {
    return {
      query: "",
    };
  },
  computed: {
    members() {
      return Store.getters.getAllMembers || [];
    },
    images() {
      return Store.getters.images || {};
    },
    viewerId() {
      return Store.getters.getViewerId;
    },
    filteredMembers() {
      const q = (this.query || "").trim().toLowerCase();
      if (!q) return this.members;
      return this.members.filter(
        (m) => m && m.label && m.label.toLowerCase().includes(q)
      );
    },
  },
  mounted() {
    window.addEventListener("keydown", this.onKeydown);
    this.$nextTick(() => {
      if (this.$refs.searchInput) {
        this.$refs.searchInput.focus();
      }
    });
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.onKeydown);
  },
  methods: {
    onKeydown(e) {
      if (e.key === "Escape") {
        this.$emit("close");
      }
    },
    isSelected(id) {
      return !!this.viewerId && String(this.viewerId) === String(id);
    },
    getImgUrl(id) {
      const imageUrl = this.images && this.images[id];
      if (imageUrl) {
        if (imageUrl.startsWith("data:") || imageUrl.startsWith("http")) {
          return imageUrl;
        }
        return "data:image/png;base64, " + imageUrl;
      }
      return require("@/assets/dp.png");
    },
    selectMember(member) {
      Store.dispatch("setViewer", {
        surname: this.surname,
        memberId: member.value,
      });
      this.$emit("selected", member.value);
      this.$emit("close");
    },
    clearSelection() {
      Store.dispatch("setViewer", {
        surname: this.surname,
        memberId: null,
      });
      this.$emit("cleared");
      this.$emit("close");
    },
  },
};
</script>

<style scoped>
.viewer-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 2100;
}

.viewer-modal-card {
  width: 100%;
  max-width: 420px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text);
  overflow: hidden;
}

.viewer-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--border);
}

.viewer-modal-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.viewer-modal-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text-subtle);
}

.viewer-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-subtle);
  font-size: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.viewer-close-btn:hover {
  background: var(--surface-2);
  color: var(--text);
}

.viewer-search-wrap {
  position: relative;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
}

.viewer-search-icon {
  position: absolute;
  left: 28px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-subtle);
  font-size: 15px;
  pointer-events: none;
}

.viewer-search-input {
  width: 100%;
  padding: 8px 34px 8px 34px;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  color: var(--text);
  font-size: 14px;
  outline: none;
}
.viewer-search-input:focus {
  border-color: var(--primary);
}

.viewer-search-clear {
  position: absolute;
  right: 24px;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--text-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.viewer-search-clear:hover {
  color: var(--text);
}

.viewer-list {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 8px;
  min-height: 120px;
}

.viewer-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 13.5px;
  color: var(--text-subtle);
}

.viewer-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}
.viewer-row:hover {
  background: var(--surface-2);
}
.viewer-row.is-selected {
  background: var(--primary-soft);
  border-color: var(--primary-border);
}

.viewer-row-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--surface-2);
  border: 1px solid var(--border);
}
.viewer-row.is-selected .viewer-row-avatar {
  border: 2px solid var(--primary);
}

.viewer-row-name {
  flex: 1 1 auto;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer-you-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--primary);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.viewer-modal-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
}

.viewer-clear-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.viewer-clear-btn:hover {
  border-color: var(--danger);
  color: var(--danger);
}
</style>
