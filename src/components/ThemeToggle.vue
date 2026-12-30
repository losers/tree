<template>
  <button
    type="button"
    class="theme-toggle-btn"
    :class="{ 'is-collapsed': isCollapsed }"
    @click="toggleTheme"
    :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
  >
    <span class="theme-icon" aria-hidden="true">{{ isDark ? '☀' : '☾' }}</span>
    <span v-if="!isCollapsed" class="theme-label">
      {{ isDark ? 'Light Mode' : 'Dark Mode' }}
    </span>
  </button>
</template>

<script>
import Store from "@/store/index";

export default {
  name: "ThemeToggle",
  props: {
    isCollapsed: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    theme() {
      return Store.state.theme || "light";
    },
    isDark() {
      return this.theme === "dark";
    },
  },
  mounted() {
    this.applyTheme(this.theme);
  },
  methods: {
    toggleTheme() {
      const nextTheme = this.isDark ? "light" : "dark";
      this.applyTheme(nextTheme);
      this.$emit("theme-changed", nextTheme);
    },
    applyTheme(theme) {
      Store.commit("setTheme", theme);
      try {
        localStorage.setItem("bloodline-theme", theme);
        document.documentElement.setAttribute("data-theme", theme);
        document.body.classList.toggle("theme-light", theme !== "dark");
        document.body.classList.toggle("theme-dark", theme === "dark");
      } catch (e) {
        console.error(e);
      }
    },
  },
};
</script>

<style scoped>
.theme-toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 24px);
  margin: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.theme-toggle-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.theme-toggle-btn.is-collapsed {
  width: 44px;
  height: 44px;
  padding: 0;
  margin: 10px auto;
}

.theme-icon {
  font-size: 15px;
  line-height: 1;
}
</style>
