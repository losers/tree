<template>
  <div class="member-drawer-wrapper">
    <Drawer @close="toggle" :align="drawerAlign" :closeable="false" :maskClosable="true">
      <div
        v-if="open"
        class="drawer-inner-container"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
        @touchcancel="handleTouchEnd"
      >
        <!-- Mobile drag handle pill -->
        <div class="drawer-drag-area" v-if="$device.mobile">
          <div class="drawer-drag-pill"></div>
        </div>

        <!-- Floating Sleek Close Button -->
        <button class="drawer-close-btn" @click="toggle" aria-label="Close profile">
          <i class="icofont-close-line"></i>
        </button>

        <!-- Error State -->
        <section v-if="errored" class="p-4 text-center">
          <div class="error-badge">
            <i class="icofont-warning text-warning" style="font-size: 32px;"></i>
          </div>
          <p class="mt-3 text-white-50 font-weight-500">{{ errored }}</p>
        </section>

        <!-- Loading State -->
        <section v-else-if="loading" class="loading-wrapper">
          <div class="modern-loader"></div>
          <span class="loading-hint mt-3">Loading profile...</span>
        </section>

        <!-- Content State -->
        <section v-else class="drawer-scroll-content">
          <!-- Hero Identity Card -->
          <div class="hero-profile-card">
            <!-- Avatar with ambient aura -->
            <div class="avatar-container">
              <div class="avatar-glow"></div>
              <div class="avatar-frame">
                <img
                  v-if="imageExists"
                  :src="previewImage"
                  alt="Avatar"
                  class="profile-avatar"
                />
                <img
                  v-else
                  src="../../assets/profile.png"
                  alt="Family Member"
                  class="profile-avatar"
                />
                <!-- Camera edit badge for admin -->
                <button
                  v-if="cookeyStatus && !view_only"
                  class="avatar-camera-btn"
                  @click="show = true"
                  title="Change photo"
                  aria-label="Change photo"
                >
                  <i class="icofont-camera"></i>
                </button>
              </div>
            </div>

            <!-- Upload confirmation button if image picked -->
            <button
              @click="uploadImage"
              v-show="showUpload"
              class="upload-confirm-btn mt-3"
              :disabled="loadingUpload"
            >
              <span v-if="!doneUpload">
                <span class="spinner-border spinner-border-sm mr-1" v-if="loadingUpload"></span>
                <i class="icofont-cloud-upload mr-1" v-else></i>
                Upload Photo
              </span>
              <span v-else class="text-success font-weight-bold">
                <i class="icofont-tick-mark mr-1"></i>
                Saved!
              </span>
            </button>

            <!-- Names -->
            <div class="profile-names">
              <div class="short-name-row">
                <h2 class="profile-short-name">{{ data.short_name }}</h2>
                <button
                  v-if="cookeyStatus && !view_only"
                  class="name-edit-btn"
                  @click="addMember(2, data)"
                  title="Edit Profile"
                >
                  <i class="icofont-ui-edit"></i>
                </button>
              </div>
              <div class="profile-full-name" v-if="data.name && data.name !== data.short_name">
                {{ data.name }}
              </div>

              <!-- Async Relation to Default Viewer (shown only when viewer is selected) -->
              <div
                v-if="viewerMember && (isSelfViewer || relationLoading || relationName)"
                class="viewer-relation-wrap"
                @click.stop
              >
                <span v-if="isSelfViewer" class="viewer-self-pill">
                  <i class="icofont-ui-user"></i> You
                </span>

                <span v-else-if="relationLoading" class="viewer-relation-loading">
                  <span class="spinner-border spinner-border-sm rel-spinner"></span>
                  <span>Checking relation...</span>
                </span>

                <div v-else-if="relationName" class="viewer-relation-row">
                  <div class="rel-lang-anchor">
                    <button
                      type="button"
                      class="rel-lang-btn"
                      @click.stop="showRelLangMenu = !showRelLangMenu"
                      :title="'Language: ' + relationLangLabel + ' (click to change default)'"
                      :aria-label="'Change relation language (current: ' + relationLangLabel + ')'"
                    >
                      <i class="icofont-globe"></i>
                    </button>

                    <div v-if="showRelLangMenu" class="rel-lang-menu" @click.stop>
                      <button
                        v-for="item in relationLangs"
                        :key="item.id"
                        type="button"
                        class="rel-lang-option"
                        :class="{ active: relationLang === item.id }"
                        @click="selectRelationLang(item.id)"
                      >
                        <span>{{ item.label }}</span>
                        <i v-if="relationLang === item.id" class="icofont-check"></i>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    class="viewer-relation-link"
                    @click="openInRelationFinder"
                    :title="'Open in Find Relation (' + viewerMember.label + ' ? ' + (data.short_name || data.name) + ')'"
                  >
                    <span class="viewer-relation-text">Your <strong>{{ relationName }}</strong></span>
                    <i class="icofont-arrow-right viewer-relation-arrow"></i>
                  </button>
                </div>
              </div>
            </div>

            <!-- Badges Row -->
            <div
              v-if="data.xtra_parent_name || data.died_on || data.is_mate"
              class="profile-badges-row"
            >
              <!-- Parent / Relation Badge -->
              <span v-if="data.xtra_parent_name" class="badge-pill badge-relation">
                <i class="icofont-users-alt-4"></i>
                <span>{{ data.gender == 1 ? "S/O:" : "D/O:" }} {{ data.xtra_parent_name }}</span>
              </span>

              <!-- Memorial Badge -->
              <span v-if="data.died_on" class="badge-pill badge-memorial">
                <i class="icofont-candle"></i>
                <span>In Memory</span>
              </span>

              <!-- Spouse Badge -->
              <span v-if="data.is_mate" class="badge-pill badge-spouse">
                <i class="icofont-heart-alt"></i>
                <span>Spouse</span>
              </span>
            </div>

            <!-- Quick Action Shortcuts Bar -->
            <div class="quick-shortcuts-bar">
              <!-- Share Member Shortcut -->
              <ShareButton
                v-if="id"
                variant="circle"
                type="member"
                :params="{ memberId: id }"
                :label="(data.short_name || data.name || 'Member') + ' Profile'"
                :message="'View ' + (data.short_name || data.name || 'this member') + ' in our family tree (view only, no PIN needed):'"
                buttonText="Share"
              />

              <!-- Personal Timeline Shortcut -->
              <router-link
                :to="{ name: 'PersonTimeline', params: { member: id } }"
                class="quick-action-item"
                title="View Timeline"
              >
                <div class="quick-icon-circle icon-timeline">
                  <i class="icofont-sand-clock"></i>
                </div>
                <span class="quick-label">Timeline</span>
              </router-link>

              <!-- Call Shortcut -->
              <a
                v-if="data.mobile"
                :href="'tel:' + data.mobile"
                class="quick-action-item"
                title="Call"
              >
                <div class="quick-icon-circle icon-call">
                  <i class="icofont-phone"></i>
                </div>
                <span class="quick-label">Call</span>
              </a>

              <!-- Email Shortcut -->
              <a
                v-if="data.email"
                :href="'mailto:' + data.email"
                class="quick-action-item"
                title="Email"
              >
                <div class="quick-icon-circle icon-mail">
                  <i class="icofont-envelope"></i>
                </div>
                <span class="quick-label">Email</span>
              </a>
            </div>
          </div>

          <!-- Modern Unified Segmented Tabs Navigation -->
          <div class="member-tabs-container mt-3 px-3">
            <div class="segmented-nav">
              <button
                class="segmented-btn"
                :class="{ active: currentTab === 'actions' }"
                @click="currentTab = 'actions'"
              >
                <i class="icofont-flash mr-1"></i>
                <span>Actions</span>
              </button>
              <button
                class="segmented-btn"
                :class="{ active: currentTab === 'info' }"
                @click="currentTab = 'info'"
              >
                <i class="icofont-id-card mr-1"></i>
                <span>Details</span>
              </button>
              <button
                class="segmented-btn"
                :class="{ active: currentTab === 'thoughts' }"
                @click="currentTab = 'thoughts'"
              >
                <i class="icofont-quote-left mr-1"></i>
                <span>Thoughts</span>
                <span v-if="thoughts.length" class="tab-count">{{ thoughts.length }}</span>
              </button>
            </div>

            <!-- Tab Panels -->
            <div class="tab-panels-body mt-3">
              <transition name="tab-fade" mode="out-in">
                <div v-if="currentTab === 'actions'" key="actions" class="tab-pane">
                  <Actions
                    :cookeyStatus="cookeyStatus"
                    :data="data"
                    :hasMate="hasMate"
                    :viewOnly="view_only"
                    v-on:actionsAddMember="addMember"
                    v-on:actionsDeleteSwipe="deleteSwipe"
                    v-on:actionsReArrange="reArrange"
                    v-on:keyTrue="cookeyStatus = true"
                  ></Actions>
                </div>
                <div v-else-if="currentTab === 'info'" key="info" class="tab-pane">
                  <MoreInfo :id="id" :data="data"></MoreInfo>
                </div>
                <div v-else-if="currentTab === 'thoughts'" key="thoughts" class="tab-pane">
                  <MemberThoughts
                    :surname="surname"
                    :personId="id"
                    :personName="data.short_name || data.name || 'this person'"
                    :thoughts="thoughts"
                    :loading="thoughtsLoading"
                    :loadError="thoughtsError"
                    v-on:added="onThoughtAdded"
                    v-on:updated="onThoughtUpdated"
                    v-on:deleted="onThoughtDeleted"
                    v-on:retry="fetchThoughts"
                  ></MemberThoughts>
                </div>
              </transition>
            </div>
          </div>
        </section>
      </div>
    </Drawer>

    <!-- DualPage rendered outside Drawer so position:fixed bottom sheet works relative to viewport -->
    <DualPage
      :reference="dualPage.ref"
      :payload="payload"
      style="position: relative; z-index: 1000 !important;"
      v-if="dualPage.callForm"
      v-on:closed="addMemberCancel"
    ></DualPage>

    <my-upload
      :class="{ 'img-picker-mob': $device.mobile }"
      field="img"
      @crop-success="cropSuccess"
      :width="200"
      :height="200"
      url
      lang-type="en"
      v-model="show"
      img-format="jpg"
    ></my-upload>
  </div>
</template>

<script>
import Drawer from "vue-simple-drawer";
import axios from "axios";
const Compress = require("compress.js");
import myUpload from "vue-image-crop-upload/upload-2.vue";
import Vue from "vue";
import VModal from "vue-js-modal";
import ProdData from "@/data.js";
import MoreInfo from "./MoreInfo";
import MemberThoughts from "./MemberThoughts";
import DualPage from "../../modals/DualPage";
import Actions from "./Actions";
import Algos from "@/algos/analytics/relation-finder";
import Store from "@/store/index";
import ShareButton from "@/components/ShareButton";
import { RELATION_LANGS, loadRelationLang, saveRelationLang, getRelationLangLabel } from "@/util/viewer";

Vue.use(VModal, {
  dynamic: true,
  injectModalsContainer: true
});

export default {
  name: "MemberData",
  props: {
    memberId: {
      type: String,
      default: null
    },
    surnameProp: {
      type: String,
      default: null
    }
  },
  components: {
    ShareButton,
    Drawer,
    "my-upload": myUpload,
    MoreInfo,
    MemberThoughts,
    DualPage,
    Actions
  },
  data() {
    return {
      loading: true,
      data: null,
      errored: false,
      open: null,
      surname: this.surnameProp || (this.$route && this.$route.params ? this.$route.params.id : ""),
      id: this.memberId || (this.$route && this.$route.params ? this.$route.params.member : ""),
      type: "",
      previewImage: null,
      imageData: "",
      show: false,
      url: null,
      showUpload: false,
      loadingUpload: false,
      doneUpload: false,
      imageExists: false,
      cookeyStatus: false,
      vloading: false,
      hasMate: false,
      retry: false,
      count: 0,
      parent_id: "",
      dualPage: {
        callForm: false,
        ref: 2
      },
      payload: {},
      activeTab: null,
      touchStartY: null,
      touchCurrentY: null,
      isDraggingDown: false,
      relationName: "",
      relationLoading: false,
      relationTree: null,
      relationGenders: null,
      relationLang: loadRelationLang(),
      relationLangs: RELATION_LANGS,
      showRelLangMenu: false,
      relationReqSeq: 0,
      thoughts: [],
      thoughtsLoading: false,
      thoughtsError: ""
    };
  },
  watch: {
    imageData: {
      handler: function(val) {
        if (val) {
          this.showUpload = true;
        }
      }
    },
    viewerId() {
      this.computeViewerRelation();
    this.fetchThoughts();
    },
    viewerMember(newVal, oldVal) {
      const newId = newVal ? String(newVal.value) : null;
      const oldId = oldVal ? String(oldVal.value) : null;
      if (newId !== oldId) {
        this.computeViewerRelation();
      }
    },
    treeDataRef() {
      if (this.viewerMember && !this.relationName && !this.relationLoading) {
        this.computeViewerRelation();
      }
    }
  },
  computed: {
    drawerAlign() {
      return (this.$device && this.$device.mobile) ? "down" : "right";
    },
    view_only: {
      get() {
        return Store.state.view_only;
      }
    },
    viewerId() {
      return Store.getters.getViewerId;
    },
    viewerMember() {
      return Store.getters.getViewerMember;
    },
    treeDataRef() {
      return Store.getters.getTreeData;
    },
    isSelfViewer() {
      return !!this.viewerId && !!this.id && String(this.id) === String(this.viewerId);
    },
    relationLangLabel() {
      return getRelationLangLabel(this.relationLang);
    },
    currentTab: {
      get() {
        if (this.activeTab) {
          return this.activeTab;
        }
        return (this.view_only || !this.cookeyStatus) ? "info" : "actions";
      },
      set(val) {
        this.activeTab = val;
      }
    }
  },
  mounted() {
    this.open = true;
    this.hasMate = (this.$route && this.$route.query && this.$route.query.hasMate) || false;
    this.cookeyStatus = false;
    if (this.$device.mobile) {
      this.toggleBodyClass("addClass", "mem-spec");
    }

    // Person Data API
    axios
      .get(
        ProdData.getHostURL() + "/tree/" + this.surname + "/person/" + this.id
      )
      .then(data => {
        if (data.data.is_mate) {
          this.hasMate = true;
        }
        this.data = data.data;
        this.count = Object.keys(this.data).length - 6;
        this.cookeyStatus = this.data.has_session;
        if (this.data.xtra_parent_id) {
          this.data.xtra_parent_name = Algos.getPersonById(
            Store.getters.getTreeData,
            this.data.xtra_parent_id
          );
        }
      })
      .catch(err => {
        this.errored = err;
      })
      .finally(() => {
        this.loading = false;
      });

    // Async relation lookup against selected default viewer
    document.addEventListener("click", this.closeRelLangMenu);
    this.computeViewerRelation();

    // Image data API
    axios
      .get(
        ProdData.getHostURL() +
          "/tree/" +
          this.surname +
          "/person/" +
          this.id +
          "/image"
      )
      .then(data => {
        if (data.data && data.data.length !== 0) {
          this.previewImage = "data:image/png;base64," + data.data[0][this.id];
          if (this.previewImage === "data:image/png;base64,undefined") {
            this.imageExists = false;
          } else {
            this.count++;
            this.imageExists = true;
          }
        }
      });
  },
  beforeDestroy() {
    document.removeEventListener("click", this.closeRelLangMenu);
  },
  methods: {
    fetchThoughts() {
      if (!this.surname || !this.id) return;
      this.thoughtsLoading = true;
      this.thoughtsError = "";
      axios
        .get(
          ProdData.getHostURL() +
            "/tree/" +
            encodeURIComponent(this.surname) +
            "/person/" +
            encodeURIComponent(this.id) +
            "/thoughts"
        )
        .then(res => {
          this.thoughts = Array.isArray(res.data) ? res.data : [];
        })
        .catch(err => {
          this.thoughtsError =
            err && err.response && typeof err.response.data === "string"
              ? err.response.data
              : "Could not load thoughts";
        })
        .finally(() => {
          this.thoughtsLoading = false;
        });
    },
    onThoughtAdded(thought) {
      if (thought) {
        this.thoughts = [thought, ...this.thoughts];
      }
    },
    onThoughtUpdated(updated) {
      if (!updated) return;
      this.thoughts = this.thoughts.map(t => (t._id === updated._id ? updated : t));
    },
    onThoughtDeleted(id) {
      this.thoughts = this.thoughts.filter(t => t._id !== id);
    },
    closeRelLangMenu() {
      if (this.showRelLangMenu) {
        this.showRelLangMenu = false;
      }
    },
    computeViewerRelation() {
      const seq = ++this.relationReqSeq;
      this.relationName = "";
      this.relationTree = null;
      this.relationGenders = null;

      if (!this.viewerMember || !this.viewerId || !this.id || this.isSelfViewer) {
        this.relationLoading = false;
        return;
      }

      const mainTree = Store.getters.getTreeData;
      if (!mainTree || !mainTree.id) {
        this.relationLoading = false;
        return;
      }

      let relTree = null;
      try {
        relTree = Algos.getRelationTree(mainTree, this.viewerId, this.id);
      } catch (e) {
        this.relationLoading = false;
        return;
      }

      if (!relTree || !relTree.id) {
        this.relationLoading = false;
        return;
      }

      const allIds = [];
      Algos.getAllIds(relTree, allIds);
      if (!allIds.length) {
        this.relationLoading = false;
        return;
      }

      this.relationLoading = true;
      axios
        .post(ProdData.getHostURL() + "/analytics/" + this.surname, allIds)
        .then((response) => {
          if (seq !== this.relationReqSeq) return;
          this.relationTree = relTree;
          this.relationGenders = response.data;
          this.updateRelationName();
        })
        .catch(() => {
          if (seq !== this.relationReqSeq) return;
          this.relationName = "";
        })
        .finally(() => {
          if (seq !== this.relationReqSeq) return;
          this.relationLoading = false;
        });
    },
    updateRelationName() {
      if (!this.relationTree || !this.relationGenders || !this.viewerId || !this.id) {
        this.relationName = "";
        return;
      }
      try {
        this.relationName = Algos.findRelationName(
          this.relationTree,
          this.relationGenders,
          this.viewerId,
          this.id,
          this.relationLang
        );
      } catch (e) {
        this.relationName = "";
      }
    },
    selectRelationLang(lang) {
      this.relationLang = lang;
      saveRelationLang(lang);
      this.showRelLangMenu = false;
      this.updateRelationName();
    },
    openInRelationFinder() {
      if (!this.viewerId || !this.id) return;
      const surname = this.surname;
      const p1 = String(this.viewerId);
      const p2 = String(this.id);
      const lang = this.relationLang;
      this.open = false;
      this.$emit("close");
      this.$router
        .push({
          name: "RelationFinder",
          params: { id: surname },
          query: { p1, p2, lang }
        })
        .catch(() => {});
    },
    uploadImage() {
      this.loadingUpload = true;
      let params = {};
      params.image_data = this.imageData;
      this.url =
        ProdData.getHostURL() +
        "/tree/" +
        this.surname +
        "/person/" +
        this.id +
        "/image";
      axios
        .post(this.url, params)
        .then(function() {})
        .catch(function() {})
        .finally(() => {
          this.doneUpload = true;
          setTimeout(() => {
            this.showUpload = false;
          }, 2000);
        });
    },
    cropSuccess(imgDataUrl) {
      var arr = imgDataUrl.split(","),
        mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]),
        n = bstr.length,
        u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      let x = new File([u8arr], "Something", { type: mime });
      const compress = new Compress();
      compress
        .compress([x], {
          size: 0.1,
          quality: 0.2,
          maxWidth: 200,
          maxHeight: 200,
          resize: true
        })
        .then(data => {
          this.imageData = data[0].data;
          this.imageExists = true;
          this.previewImage = "data:image/png;base64, " + this.imageData;
        });
    },
    toggle() {
      this.open = false;
      this.$emit("close");
      if (this.memberId) {
        return;
      }
      let routerLink = {};
      if (this.$route.params.subtree_id) {
        routerLink = {
          name: "Subtrees",
          params: { subtree_id: this.$route.params.subtree_id }
        };
      } else {
        routerLink = {
          name: "MainTree",
          params: { id: this.$route.params.id }
        };
      }
      this.$router.push(routerLink);
    },
    addMember(num, memData) {
      this.payload.memData = memData;
      this.payload.gender = this.data.gender == 0 ? "male" : "female";
      this.payload.type = num;
      this.dualPage.callForm = true;
      this.dualPage.ref = 2;
      if (this.data.is_mate) {
        this.payload.parent_id = this.data.parent_id;
        this.payload.xtra_parent_id = this.id;
      } else {
        this.payload.parent_id = this.id;
      }
    },
    deleteSwipe() {
      this.dualPage.callForm = true;
      this.dualPage.ref = 3;
      this.payload.name = this.data.name;
      this.payload.is_mate = this.data.is_mate;
      this.payload.gender = this.data.gender;
    },
    reArrange() {
      this.dualPage.callForm = true;
      this.dualPage.ref = 9;
      this.payload.parent_id = this.data.parent_id;
    },
    addMemberCancel() {
      this.dualPage.callForm = false;
    },
    handleTouchStart(e) {
      if (!this.$device || !this.$device.mobile) return;
      const drawer = this.$el.querySelector(".vue-simple-drawer");
      if (drawer && drawer.scrollTop > 5) {
        this.isDraggingDown = false;
        return;
      }
      this.touchStartY = e.touches[0].clientY;
      this.touchCurrentY = this.touchStartY;
      this.isDraggingDown = false;
    },
    handleTouchMove(e) {
      if (!this.$device || !this.$device.mobile || !this.touchStartY) return;
      const drawer = this.$el.querySelector(".vue-simple-drawer");
      if (drawer && drawer.scrollTop > 5) return;

      this.touchCurrentY = e.touches[0].clientY;
      const deltaY = this.touchCurrentY - this.touchStartY;

      if (deltaY > 8) {
        this.isDraggingDown = true;
        if (drawer) {
          drawer.style.transition = "none";
          drawer.style.transform = `translate3d(0, ${deltaY}px, 0)`;
        }
      }
    },
    handleTouchEnd() {
      if (!this.$device || !this.$device.mobile || !this.isDraggingDown) {
        this.touchStartY = null;
        this.isDraggingDown = false;
        return;
      }
      const deltaY = this.touchCurrentY - this.touchStartY;
      const drawer = this.$el.querySelector(".vue-simple-drawer");

      this.touchStartY = null;
      this.isDraggingDown = false;

      if (drawer) {
        if (deltaY > 80) {
          drawer.style.transition = "transform 0.25s cubic-bezier(0.4, 0, 0.6, 1)";
          drawer.style.transform = "translate3d(0, 100%, 0)";
          setTimeout(() => {
            this.toggle();
            if (drawer) {
              drawer.style.transform = "";
              drawer.style.transition = "";
            }
          }, 250);
        } else {
          drawer.style.transition = "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)";
          drawer.style.transform = "translate3d(0, 0, 0)";
          setTimeout(() => {
            if (drawer) {
              drawer.style.transform = "";
              drawer.style.transition = "";
            }
          }, 200);
        }
      }
    },
    toggleBodyClass(addRemoveClass, className) {
      const el = document.body;
      if (addRemoveClass === "addClass") {
        el.classList.add(className);
      } else {
        el.classList.remove(className);
      }
    }
  },
  destroyed() {
    this.toggleBodyClass("removeClass", "mem-spec");
  }
};
</script>

<style>
/* Vue Image Crop Upload adjustments */
.vicp-img {
  max-width: none;
}
.img-picker-mob .vicp-wrap {
  width: 320px;
  height: 520px;
}

/* Base Drawer Customization */
.vue-simple-drawer {
  position: fixed !important;
  background: var(--surface) !important;
  
  
  border-left: 1px solid var(--surface-2) !important;
  color: var(--text);
  
  width: 440px !important;
  max-width: 100% !important;
  right: 0 !important;
  left: auto !important;
  top: 0 !important;
  bottom: 0 !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  padding: 0 !important;
  z-index: 101 !important;
}

.mask {
  z-index: 100 !important;
  
  
  background-color: rgba(5, 8, 18, 0.6) !important;
}

/* Mobile bottom-sheet drawer adaptation */
@media (max-width: 768px) {
  .vue-simple-drawer {
    width: 100% !important;
    max-width: 100% !important;
    left: 0 !important;
    right: 0 !important;
    top: 50px !important;
    bottom: 0 !important;
    border-radius: 24px 24px 0 0 !important;
    border-left: none !important;
    border-top: 1px solid var(--border) !important;
    
    overflow-y: auto !important;
    -webkit-overflow-scrolling: touch !important;
  }

  .animated.bounceIndown {
    
    animation-duration: 0.32s !important;
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1) !important;
  }

  .animated.bounceOutdown {
    
    animation-duration: 0.25s !important;
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1) !important;
  }
}





.drawer-inner-container {
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding-bottom: max(32px, env(safe-area-inset-bottom));
}

.drawer-scroll-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* Mobile drag indicator */
.drawer-drag-area {
  width: 100%;
  padding: 14px 0 8px 0;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: grab;
  touch-action: pan-y;
  flex-shrink: 0;
}

.drawer-drag-pill {
  width: 44px;
  height: 5px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 99px;
  margin: 0;
}

/* Sleek close button */
.drawer-close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  z-index: 10;
  transition: all 0.2s ease;
}
.drawer-close-btn:hover {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  transform: scale(1.06);
}

/* Hero Profile Card */
.hero-profile-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 28px 20px 24px 20px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--surface-2);
}

/* Avatar & Halo */
.avatar-container {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 124px;
  height: 124px;
  border-radius: 50%;
  background: var(--primary);
  
  opacity: 0.65;
  
}



.avatar-frame {
  position: relative;
  width: 110px;
  height: 110px;
  z-index: 1;
}

.profile-avatar {
  width: 110px;
  height: 110px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--border);
  
}

.avatar-camera-btn {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--primary);
  border: 2px solid #0f1424;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  cursor: pointer;
  
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.avatar-camera-btn:hover {
  transform: scale(1.12);
}

/* Upload confirm button */
.upload-confirm-btn {
  background: var(--primary);
  color: white;
  border: none;
  border-radius: 99px;
  padding: 6px 18px;
  font-size: 13px;
  font-weight: 600;
  
  cursor: pointer;
  transition: all 0.2s ease;
}
.upload-confirm-btn:hover {
  transform: translateY(-1px);
  
}

/* Names Section */
.profile-names {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.short-name-row {
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-short-name {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
  letter-spacing: -0.3px;
}

.name-edit-btn {
  background: transparent;
  border: none;
  color: #64748b;
  font-size: 15px;
  cursor: pointer;
  padding: 4px;
  margin-left: 6px;
  transition: color 0.2s ease;
}
.name-edit-btn:hover {
  color: var(--primary);
}

.profile-full-name {
  font-size: 13.5px;
  color: var(--text-subtle);
  margin-top: 3px;
  font-weight: 500;
}

.viewer-relation-wrap {
  margin-top: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.viewer-self-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
}

.viewer-relation-loading {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-subtle);
}

.rel-spinner {
  width: 12px !important;
  height: 12px !important;
  border-width: 1.5px !important;
}

.viewer-relation-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.viewer-relation-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 4px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.18s ease;
}
.viewer-relation-link strong {
  color: var(--primary);
  font-weight: 700;
  transition: color 0.18s ease;
}
.viewer-relation-link:hover {
  color: var(--text);
}
.viewer-relation-link:hover .viewer-relation-text strong {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.viewer-relation-arrow {
  font-size: 14px;
  color: var(--primary);
  display: inline-block;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.viewer-relation-link:hover .viewer-relation-arrow {
  transform: translateX(5px);
}

.rel-lang-anchor {
  position: relative;
  display: inline-flex;
}

.rel-lang-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--text-subtle);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}
.rel-lang-btn:hover {
  color: var(--primary);
  background: var(--primary-soft);
}

.rel-lang-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  min-width: 120px;
  padding: 4px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rel-lang-option {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}
.rel-lang-option:hover {
  background: var(--surface-2);
}
.rel-lang-option.active {
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

/* Badges Row */
.profile-badges-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 99px;
  
}

.badge-male {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.badge-female {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.badge-relation {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.badge-memorial {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.badge-spouse {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

/* Quick Action Shortcuts Bar */
.quick-shortcuts-bar {
  display: flex;
  justify-content: center;
  gap: 16px;
  padding-top: 0;
  border-top: 1px solid var(--surface-2);
  width: 100%;
}

.quick-action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--text-muted);
  text-decoration: none !important;
  cursor: pointer;
  transition: transform 0.2s ease;
  padding: 0;
}
.quick-action-item:hover {
  transform: translateY(-2px);
}

.quick-icon-circle {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: all 0.2s ease;
}

.icon-timeline {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}
.quick-action-item:hover .icon-timeline {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.icon-call {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}
.quick-action-item:hover .icon-call {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.icon-mail {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}
.quick-action-item:hover .icon-mail {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.icon-edit {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}
.quick-action-item:hover .icon-edit {
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
}

.quick-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-subtle);
}

/* Modern Segmented Navigation */
.member-tabs-container {
  width: 100%;
}

.segmented-nav {
  display: flex;
  background: var(--surface-2);
  padding: 4px;
  border-radius: 14px;
  border: 1px solid var(--surface-2);
}

.segmented-btn {
  flex: 1;
  padding: 9px 8px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--text-subtle);
  font-weight: 600;
  font-size: 13px;
  white-space: nowrap;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.tab-count {
  margin-left: 5px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: var(--primary-soft);
  color: var(--primary);
  line-height: 1.3;
}

.segmented-btn:hover {
  color: var(--text);
}

.segmented-btn.active {
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.tab-panels-body {
  width: 100%;
}

.tab-fade-enter-active,
.tab-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.tab-fade-enter {
  opacity: 0;
  transform: translateY(4px);
}
.tab-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Modern Molecular Loader */
.loading-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}
.loading-hint {
  font-size: 13px;
  color: var(--text-subtle);
  letter-spacing: 0.3px;
}
.modern-loader {
  position: relative;
  width: 48px;
  height: 48px;
  animation: loader-spin 2s linear infinite;
}
.modern-loader::before,
.modern-loader::after {
  content: '';
  position: absolute;
  top: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary);
  
  
}
.modern-loader::after {
  bottom: 0;
  top: auto;
  background: var(--primary);
  
  
}
@keyframes loader-spin { 100% { transform: rotate(360deg); } }

</style>