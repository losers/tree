<template>
  <div
    style="min-height: 100vh"
    class="selections-wrapper bloodline-app"
    :class="[isDark ? 'theme-dark' : 'theme-light', { 'is-tree-layout': isTreeView }]"
  >
    <!-- Top Navigation Bar wrapper: synced with sidebar so title & page content share the exact same center -->
    <div
      class="navbar-outer"
      :class="[
        { 'navbar-hidden': isModalActive },
        !$device.mobile ? (isCollapsed ? 'has-sidebar-collapsed' : 'has-sidebar') : 'is-mobile'
      ]"
    >
      <div class="navbar">
        <!-- Back Btn for Subtree -->
        <div
          v-if="$device.mobile && $route.params.subtree_id && !title.isClkd"
          class="back-btn"
        >
          <router-link :to="{ name: 'MainTree', params: { id: $route.params.id } }">
            <i class="icofont-arrow-left"></i> Home
          </router-link>
        </div>

        <!-- Drawer Icon for Mobile -->
        <div class="drawer-icon" v-else-if="$device.mobile && !title.isClkd">
          <side-drawer></side-drawer>
        </div>

        <!-- Main Title -->
        <div v-if="!title.isClkd" class="title cursor" @click="titleClk" :title="isEditable ? 'Click to rename' : ''">
          <div class="title-text">
            {{ storeTitle }}
          </div>
        </div>

        <!-- Title Update Input Box (Centered) -->
        <div v-else class="title-edit-wrap">
          <button type="button" class="edit-icon-btn edit-cancel" @click="title.isClkd = false" title="Cancel">
            <i class="icofont-close-line"></i>
          </button>
          <input
            v-model="title.input"
            class="titleInput"
            autofocus
            @keyup.enter="titleUpdate"
          />
          <button
            v-if="!title.isUpdating"
            type="button"
            class="edit-icon-btn edit-save"
            @click="titleUpdate"
            title="Save"
          >
            <i class="icofont-check"></i>
          </button>
          <div
            v-else
            class="spinner-border spinner-border-sm"
            style="justify-self: center;"
          ></div>
        </div>

        <!-- Optional Viewer Picker Button (Right side) -->
        <button
          v-if="!title.isClkd && hasMembers"
          type="button"
          class="viewer-trigger-btn"
          :class="{ 'has-viewer': !!viewerMember }"
          @click.stop="showViewerPicker = true"
          :title="viewerButtonTitle"
          :aria-label="viewerButtonTitle"
        >
          <img
            v-if="viewerMember"
            class="viewer-trigger-avatar"
            :src="viewerAvatarUrl"
            :alt="viewerMember.label"
          />
          <i v-else class="icofont-ui-user"></i>
        </button>
      </div>
    </div>

    <viewer-picker-modal
      v-if="showViewerPicker"
      :surname="$route.params.id"
      @selected="onViewerSelected"
      @close="showViewerPicker = false"
    />

    <!-- Desktop Side Navigation Bar -->
    <div v-if="!$device.mobile" class="h-100">
      <SidebarMenu
        :menu="menu"
        :theme="isDark ? 'black-theme' : 'white-theme'"
        @toggle-collapse="onToggleCollapse"
        :width="'240px'"
        :widthCollapsed="'68px'"
      >
        <div slot="footer">
          <theme-toggle :is-collapsed="isCollapsed" @theme-changed="onThemeChanged" />
        </div>
        <span slot="toggle-icon">
          <i class="icofont-arrow-left"></i><i class="icofont-arrow-right"></i>
        </span>
      </SidebarMenu>

      <div
        class="content-area"
        :class="{ 'is-tree-layout': isTreeView }"
        :style="{ 'margin-left': isCollapsed ? '68px' : '240px' }"
      >
        <router-view></router-view>
      </div>
    </div>

    <!-- Mobile Router View -->
    <div v-else class="content-area is-mobile" :class="{ 'is-tree-layout': isTreeView }">
      <router-view class="h100"></router-view>
    </div>
  </div>
</template>

<script>
import Store from "@/store/index";
import { SidebarMenu } from "vue-sidebar-menu";
import "vue-sidebar-menu/dist/vue-sidebar-menu.css";
import SideDrawer from "@/components/t-party/SideDrawer";
import ThemeToggle from "@/components/ThemeToggle";
import ViewerPickerModal from "@/components/ViewerPickerModal";
import Axios from "axios";
import ProdData from "../data";

export default {
  async mounted() {
    const savedTheme = localStorage.getItem("bloodline-theme") || "light";
    Store.commit("setTheme", savedTheme);

    const surname = this.$route.params.id;
    Store.dispatch("treeSetup", surname);
  },
  computed: {
    currentTheme() {
      return Store.state.theme || "light";
    },
    isDark() {
      return this.currentTheme === "dark";
    },
    storeTitle: {
      get() {
        if (!this.$route.params.subtree_id) {
          return Store.state.title;
        } else {
          return Store.state.subtree_meta.title
            ? Store.state.subtree_meta.title
            : `${Store.state.sub_member_data.short_name}'s Tree`;
        }
      },
    },
    subtreeTitle: {
      get() {
        return Store.state.subtree;
      },
    },
    isEditable: {
      get() {
        return Store.getters.getIsEditable;
      },
    },
    isModalActive() {
      const name = this.$route.name;
      return name === 'MemberData' || name === 'SubMemberData';
    },
    isTreeView() {
      const name = this.$route.name;
      return name === 'Tree' || name === 'MemberData' || name === 'Subtrees' || name === 'SubMemberData';
    },
    hasMembers() {
      return Array.isArray(Store.getters.getAllMembers) && Store.getters.getAllMembers.length > 0;
    },
    viewerMember() {
      return Store.getters.getViewerMember;
    },
    viewerAvatarUrl() {
      if (!this.viewerMember) return require("@/assets/dp.png");
      const imgs = Store.getters.images || {};
      const imageUrl = imgs[this.viewerMember.value];
      if (imageUrl) {
        if (imageUrl.startsWith("data:") || imageUrl.startsWith("http")) {
          return imageUrl;
        }
        return "data:image/png;base64, " + imageUrl;
      }
      return require("@/assets/dp.png");
    },
    viewerButtonTitle() {
      if (this.viewerMember) {
        return `Viewing as ${this.viewerMember.label} (click to change)`;
      }
      return "Select yourself (optional)";
    },
  },
  watch: {
    "$route.params.id"(newSurname, oldSurname) {
      if (newSurname && newSurname !== oldSurname) {
        Store.dispatch("loadViewer", newSurname);
      }
    },
  },
  components: {
    SidebarMenu,
    SideDrawer,
    ThemeToggle,
    ViewerPickerModal,
  },
  data() {
    return {
      isCollapsed: false,
      showViewerPicker: false,
      title: {
        isClkd: false,
        isUpdating: false,
        input: "",
      },
      subTitle: {
        isClkd: false,
        isUpdating: false,
        input: "",
      },
      menu: [
        {
          header: true,
          title: "Bloodline",
          hiddenOnCollapse: true,
        },
        {
          href: "/",
          title: "All Families",
          icon: "icofont-arrow-left",
        },
        {
          href: `/${this.$route.params.id}`,
          title: "Family Tree",
          icon: "icofont-tree",
        },
        {
          href: `/${this.$route.params.id}/relation-finder`,
          title: "Find Relation",
          icon: "icofont-search-2",
        },
        {
          href: `/${this.$route.params.id}/partial-tree`,
          title: "Small Tree",
          icon: "icofont-site-map",
        },
        {
          href: `/${this.$route.params.id}/events`,
          title: "Events",
          icon: "icofont-ui-calendar",
        },
        {
          href: `/${this.$route.params.id}/timeline`,
          title: "Timeline",
          icon: "icofont-sand-clock",
        },
        {
          href: `/${this.$route.params.id}/stories`,
          title: "Stories",
          icon: "icofont-read-book",
        },
        {
          href: `/${this.$route.params.id}/quiz`,
          title: "Quiz",
          icon: "icofont-brain",
        },
        {
          href: `/${this.$route.params.id}/settings`,
          title: "Settings",
          icon: "icofont-gear",
        },
      ],
    };
  },

  methods: {
    titleUpdate() {
      this.title.isUpdating = true;
      let url = `${ProdData.getHostURL()}/meta/${this.$route.params.id}/update-title`;
      let params = {
        title: this.title.input,
      };
      if (this.$route.params.subtree_id) {
        params.subtree_id = this.$route.params.subtree_id;
      }
      Axios.put(url, params)
        .then((data) => {
          this.toggleTitleClick();
          data = data.data;
          if (!this.$route.params.subtree_id) {
            Store.dispatch("setTitle", data);
          } else {
            Store.state.subtree_meta.title = data;
          }
        })
        .catch((err) => console.log(err))
        .finally(() => (this.title.isUpdating = false));
    },
    onToggleCollapse(collapsed) {
      this.isCollapsed = collapsed;
    },
    toggleTitleClick() {
      this.title.isClkd = !this.title.isClkd;
    },
    titleClk() {
      if (this.isEditable) {
        this.title.isClkd = true;
        this.title.input = `${this.storeTitle}`;
      }
    },
    onThemeChanged(theme) {
      Store.commit("setTheme", theme);
    },
    onViewerSelected(memberId) {
      this.$nextTick(() => {
        if (!this.isTreeView || !memberId) return;
        const safeId = String(memberId).replace(/"/g, '\\"');
        const el = document.querySelector(`[data-member-id="${safeId}"]`);
        if (el && typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
        }
      });
    },
  },
};
</script>

<style scoped>
.selections-wrapper {
  background: var(--bg-gradient, var(--bg));
  background-color: var(--bg);
  color: var(--text);
  min-height: 100vh;
}

.cursor {
  cursor: pointer;
}

/* Navbar outer container aligns with the content area center (not full viewport center) */
.navbar-outer {
  position: fixed;
  top: 12px;
  right: 0;
  left: 0;
  padding: 0 16px;
  display: flex;
  justify-content: center;
  z-index: 50;
  pointer-events: none;
  transition: left 0.15s ease;
}
.navbar-outer.has-sidebar {
  left: 240px;
}
.navbar-outer.has-sidebar-collapsed {
  left: 68px;
}
.navbar-outer.is-mobile {
  left: 0;
  padding: 0 12px;
}
.navbar-outer.navbar-hidden {
  z-index: 0 !important;
}

.navbar {
  pointer-events: auto;
  display: flex !important;
  flex-wrap: nowrap !important;
  justify-content: center !important;
  align-items: center !important;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  height: 52px;
  color: var(--text);
  width: 100%;
  max-width: 680px;
  padding: 0 16px !important;
  position: relative;
  box-sizing: border-box;
}

.content-area {
  padding: 80px 24px 48px;
  min-height: 100vh;
  background: transparent;
  transition: margin-left 0.15s ease;
}
.content-area.is-mobile {
  margin-left: 0 !important;
  padding: 76px 12px 48px;
}
.selections-wrapper.is-tree-layout {
  height: 100vh;
  min-height: 100vh;
  overflow: hidden;
}
.content-area.is-tree-layout {
  height: 100vh;
  min-height: 100vh;
  overflow: hidden;
  padding: 68px 0 34px;
}
.content-area.is-mobile.is-tree-layout {
  padding: 68px 0 34px;
}

.title {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  font-size: 18px;
  font-weight: 700;
  text-align: center;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 52px;
  color: var(--text);
}

.title-text {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  max-width: 100%;
}

.title-edit-wrap {
  width: 100%;
  display: grid !important;
  grid-template-columns: 36px 1fr 36px;
  align-items: center;
  gap: 8px;
}

.edit-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  cursor: pointer;
  justify-self: center;
}
.edit-icon-btn:hover {
  background: var(--surface-2);
}
.edit-cancel {
  color: var(--danger);
}
.edit-save {
  color: var(--primary);
}

.titleInput {
  width: 100%;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  color: var(--text);
  padding: 5px 12px;
  font-size: 15px;
  font-weight: 600;
  text-align: center;
  outline: none;
}

.titleInput:focus {
  border-color: var(--primary);
}

.drawer-icon,
.back-btn {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  z-index: 10;
}

.back-btn a {
  color: var(--primary) !important;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
}

.viewer-trigger-btn {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
  z-index: 10;
}
.viewer-trigger-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.viewer-trigger-btn.has-viewer {
  border: 2px solid var(--primary);
  padding: 1px;
  background: var(--primary-soft);
}
.viewer-trigger-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

/* Simple flat sidebar */
::v-deep .v-sidebar-menu {
  background: var(--surface) !important;
  border-right: 1px solid var(--border) !important;
  height: 100vh !important;
  margin: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding-top: 12px !important;
}

::v-deep .v-sidebar-menu.vsm_collapsed {
  width: 68px !important;
  max-width: 68px !important;
  min-width: 68px !important;
}

::v-deep .v-sidebar-menu .vsm--link:focus,
::v-deep .v-sidebar-menu .vsm--link:focus-visible {
  outline: none !important;
}

::v-deep .v-sidebar-menu .vsm--list .vsm--link {
  margin: 2px 8px !important;
  border-radius: 8px !important;
  color: var(--text-muted) !important;
  transition: background-color 0.15s ease, color 0.15s ease !important;
}

::v-deep .v-sidebar-menu .vsm--list .vsm--link_active {
  background: var(--primary-soft) !important;
  color: var(--primary) !important;
  border-left: none !important;
  box-shadow: none !important;
}

::v-deep .v-sidebar-menu .vsm--list .vsm--link_active .vsm--title,
::v-deep .v-sidebar-menu .vsm--list .vsm--link_active .vsm--icon {
  color: var(--primary) !important;
}

::v-deep .v-sidebar-menu .vsm--list .vsm--link_hover {
  background: var(--surface-2) !important;
  transform: none !important;
}

::v-deep .v-sidebar-menu.vsm_collapsed .vsm--list .vsm--link {
  padding: 10px 0 !important;
  justify-content: center !important;
}

::v-deep .v-sidebar-menu.vsm_collapsed .vsm--list .vsm--icon {
  margin-right: 0 !important;
}

::v-deep .v-sidebar-menu .vsm--icon {
  background-color: transparent !important;
  color: var(--text-subtle) !important;
  font-size: 18px !important;
}

::v-deep .v-sidebar-menu .vsm--title {
  font-weight: 500 !important;
  font-size: 14px !important;
  color: var(--text) !important;
}

::v-deep .v-sidebar-menu .vsm--header {
  color: var(--primary) !important;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 700 !important;
  font-size: 12px !important;
  margin-top: 6px !important;
  padding: 8px 16px !important;
}

::v-deep .v-sidebar-menu .vsm--toggle-btn {
  background: transparent !important;
  border-top: 1px solid var(--border) !important;
  color: var(--text-subtle) !important;
  border-radius: 0 !important;
}

::v-deep .v-sidebar-menu .vsm--toggle-btn:hover {
  background: var(--surface-2) !important;
  color: var(--primary) !important;
}

::v-deep .v-sidebar-menu .vsm--mobile-item {
  background: transparent !important;
}

::v-deep .v-sidebar-menu .vsm--mobile-item > .vsm--item > .vsm--link {
  margin: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 14px !important;
  height: 44px !important;
  line-height: 44px !important;
  display: flex !important;
  align-items: center !important;
}

::v-deep .v-sidebar-menu .vsm--mobile-bg {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 8px !important;
  box-shadow: none !important;
}
</style>
