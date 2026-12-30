<template>
  <div id="app" style="height: 100%" :class="[{ 'o-auto': $device.mobile }, 'fade-in-up']">
    <div :class="['tree-bg-glow', { 'anim-paused': customization && !customization.bgAnimation }]"></div>
    <!-- All errors are handeled here -->
    <section v-if="errored" class="h100">
      <error
        v-if="errored.response.status == 404"
        :msg="errored.response.data"
        >{{ errored }}</error
      >
      <DualPage
        :payload="authModal.payload"
        :reference="5"
        v-if="authModal.show == true"
        v-on:closed="authModal.show = false"
      ></DualPage>

      <div v-if="errored.response.status == 403">
        <div style="display: flex">
          <router-link :to="{ name: 'Home' }" class="mt-2 ml-1">
            <i class="icofont-arrow-left"></i>
            Back
          </router-link>
        </div>
        <img
          src="@/assets/no_entry.jpg"
          alt="No Entry"
          style="margin-top: 50px; margin-bottom: 30px"
        />
        <h2 style="margin-bottom: 20px">
          You don't have access for "{{ metadata.title }}"
        </h2>
        <button class="btn btn-success" @click="openAuthBox">Enter PIN</button>

        <div style="margin-top: 20px" v-if="helper.main_show">
          <a @click="toggleHelper" style="color: blue; cursor: pointer"
            >Help !</a
          >
          <div v-if="helper.show">
            <p>
              Change Cookie Settings in {{ helper.browser }} Browser, to allow
              all third-party cookies.
            </p>
            <p style="color: grey">
              ( In case if you still face problem, Mail to
              "bloodline.helpline@gmail.com" and we can have quick one-on-one
              session to fix this )
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Loads when a tree is found -->
    <section v-else>
      <router-view></router-view>
      <div v-if="loading">
        <center style="padding-top: 240px">
          <div class="spinner-border" style="transform: scale(3);"></div>
        </center>
      </div>

      <div v-else>
        <!-- Dual page for Add Root Edit form and  -->
        <DualPage
          :reference="dualPageData.reference"
          :payload="metadata[0]"
          v-on:closed="dualPageClosed"
          v-if="dualPageData.showDualPage"
        ></DualPage>

        <!-- Promotional Pages -->
        <Promotional :numOfMembers="numOfMembers"/>

        <!-- Called When No data is found -->
        <div v-if="tempData == undefined" class="tree-empty-state-container">
          <div class="empty-state-card">
            <div class="empty-icon-circle">
              <i class="icofont-tree"></i>
            </div>
            <h2 class="empty-title">Start your family tree</h2>
            <p class="empty-subtitle">Add yourself first. Then add parents, partners, and kids.</p>

            <div class="empty-action-wrap" v-if="is_session">
              <button class="empty-add-btn" @click="dualPage(1)">
                <i class="icofont-plus"></i>
                <span>Add Yourself</span>
              </button>
            </div>

            <div v-else class="empty-key-box">
              <div class="key-card">
                <label class="key-label">Enter 4-digit PIN to edit:</label>
                <div class="key-input-row">
                  <input
                    class="key-field"
                    placeholder="••••"
                    v-model="cookey"
                    onkeypress="if(this.value.length==4) return false;"
                    type="number"
                  />
                  <button
                    v-show="cookey.length == 4"
                    @click="validate"
                    class="key-submit-btn"
                    :class="{ 'retry-btn': retry }"
                    :disabled="vloading"
                  >
                    <span class="spinner-border spinner-border-sm mr-1" v-show="vloading"></span>
                    {{ retry ? "Try again" : "Unlock" }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Displays Origial Tree Map -->
        <div v-else>
          <center>
            <div>
              <!-- Download Tree -->
              <button
                class="btn download-tree-btn"
                @click="puppyDownload"
                id="download-pic"
                :disabled="puppyData.loader"
                v-if="!puppyData.downloaded && numOfMembers > 1"
                title="Download image"
              >
                <i class="icofont-download" v-if="!puppyData.loader"></i>
                <div
                  class="spinner-border"
                  style="height: 22px; width: 22px; color: white"
                  role="status"
                  v-else
                ></div>
              </button>

              <!-- Downloaded Successfully -->
              <div
                v-else-if="numOfMembers > 1"
                class="download-tree-pic-body"
                style="position: absolute; top: 85px; z-index: 10; right: 10px"
              >
                <!-- Message -->
                <div
                  class="download-msg"
                  :style="{
                    width: puppyData.hide ? '0px' : '260px',
                    'font-size': puppyData.hide ? '0px' : '18px',
                    color: puppyData.hide ? '#7ac142' : 'white',
                  }"
                >
                  Saved
                </div>
                <!-- Ticker -->
                <tick></tick>
              </div>

              <!-- Customize Tree Button -->
              <button
                class="btn customize-tree-btn"
                @click="isCustomizerOpen = true"
                id="customize-tree-btn"
                title="Change look"
              >
                <i class="icofont-paint"></i>
              </button>

              <!-- Share Family Tree Button -->
              <ShareButton
                class="share-tree-btn-wrap"
                type="tree"
                :label="((metadata[0] && metadata[0].title) || surname) + ' Family Tree'"
                :message="'View our family tree on Bloodline (view only, no PIN needed):'"
                iconOnly
                buttonTitle="Share family tree"
              />
            </div>

            <!-- View Controls -->
            <div class="view-controls">
              <button class="my-btn view-control-btn" @click="zoomIn" title="Zoom in">
                <i class="icofont-plus"></i>
              </button>
              <button class="my-btn view-control-btn" @click="zoomOut" title="Zoom out">
                <i class="icofont-minus"></i>
              </button>
            </div>

            <!-- Minimap -->
            <div class="minimap-container" :class="{ 'minimap-visible': minimap.visible }" v-if="minimap.treeWidth > 0" @click="minimapClick" @mousedown="startMinimapDrag" @mouseenter="keepMinimapVisible" @mouseleave="hideMinimapDelayed">
              <div class="minimap-canvas" :style="minimapCanvasStyle">
                <div class="minimap-viewport" :style="minimapViewportStyle"></div>
              </div>
            </div>

            <!-- Tree with Zoom -->
            <div 
              class="tree-pan-zoom-container"
              @wheel="doZoom"
              @scroll="updateMinimap"
              ref="treeContainer"
            >
              <div class="tree-wrapper" :style="wrapperStyle">
                <div class="tree-canvas" ref="treeCanvas" :style="{ transform: `scale(${pan.scale})` }">
                  <div
                    id="tree-export-surface"
                    ref="exportSurface"
                    class="tree-export-surface"
                    :class="treeCanvasClasses"
                    :style="treeCustomCssVars"
                  >
                    <!-- Decorative Canvas Frame Overlay -->
                    <div
                      v-if="customization && customization.canvasFrame && customization.canvasFrame !== 'none'"
                      class="canvas-frame-overlay"
                      :class="`frame-type-${customization.canvasFrame}`"
                    >
                      <div class="frame-corner frame-tl">
                        <svg viewBox="0 0 40 40" class="corner-svg"><path class="corner-path" d="M 0,0 L 40,0 C 35,12 28,18 22,22 C 18,28 12,35 0,40 Z" /><circle cx="12" cy="12" r="3.5" class="corner-dot" /></svg>
                      </div>
                      <div class="frame-corner frame-tr">
                        <svg viewBox="0 0 40 40" class="corner-svg"><path class="corner-path" d="M 40,0 L 0,0 C 5,12 12,18 18,22 C 22,28 28,35 40,40 Z" /><circle cx="28" cy="12" r="3.5" class="corner-dot" /></svg>
                      </div>
                      <div class="frame-corner frame-bl">
                        <svg viewBox="0 0 40 40" class="corner-svg"><path class="corner-path" d="M 0,40 L 40,40 C 35,28 28,22 22,18 C 18,12 12,5 0,0 Z" /><circle cx="12" cy="28" r="3.5" class="corner-dot" /></svg>
                      </div>
                      <div class="frame-corner frame-br">
                        <svg viewBox="0 0 40 40" class="corner-svg"><path class="corner-path" d="M 40,40 L 0,40 C 5,28 12,22 18,18 C 22,12 28,5 40,0 Z" /><circle cx="28" cy="28" r="3.5" class="corner-dot" /></svg>
                      </div>
                    </div>

                    <TreeChart
                      :key="treeRenderKey"
                      :json="tempData"
                      :images="images"
                      :class="{ landscape: landscape.length }"
                      @click-node="clickNode"
                      @toggle-extend="onToggleExtend"
                      style="padding-top: 80px;"
                    />

                    <!-- First Member Onboarding Guide: Displayed directly below the person -->
                    <div v-if="tempData && !tempData.children && !tempData.mate" class="first-member-guide no-export">
                      <div class="guide-arrow-box">
                        <i class="icofont-long-arrow-up guide-arrow-icon"></i>
                      </div>
                      <div class="guide-prompt-pill">
                        Click your card to add parents, partner, or kids
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </center>

          <!-- Share Button For Mobile -->
          <button
            @click="shareTree"
            class="btn bottombtn"
            style="left: 10px;"
            v-if="$device.mobile"
          >
            <i class="icofont-share"></i>
          </button>
          <footer class="foot">
            <p>
              With
              <i class="icofont-heart" style="color: red"></i>
              by
              <a>Losers</a>
            </p>
          </footer>
        </div>
      </div>
    </section>

    <!-- Tree Customizer Studio Modal / Drawer -->
    <TreeCustomizer :isOpen="isCustomizerOpen" @close="isCustomizerOpen = false" />
  </div>
</template>

<script>
import TreeChart from "@/components/TreeChart";
import TreeCustomizer from "@/components/TreeCustomizer";
import ShareButton from "@/components/ShareButton";
import { generateTreeCssVars } from "@/util/treeThemes";
import axios from "axios";
import Error from "@/views/Error";
import Store from "@/store/index";
import ProData from "@/data.js";
import DualPage from "@/modals/DualPage";
import Promotional from  "@/components/promotional";
import { touchRipple } from "vue-touch-ripple";
import "vue-touch-ripple/dist/vue-touch-ripple.css";
import * as htmlToImage from "html-to-image";
import Tick from "@/components/small/tick";
import bomb from "@/bomb";

export default {
  name: "MainTree",
  components: {
    TreeChart,
    TreeCustomizer,
    ShareButton,
    Error,
    DualPage,
    touchRipple,
    Tick,
    Promotional
  },
  data() {
    return {
      isCustomizerOpen: false,
      puppyData: {
        loader: false,
        hide: false,
        downloaded: false,
      },
      landscape: [],
      surname: this.$route.params.id,
      cookey: "",
      cookeyStatus: null,
      vloading: false,
      retry: false,
      sess: null,
      on_board: false,
      dualPageData: {
        showDualPage: false,
        reference: null,
        payload: {},
      },
      authModal: {
        payload: {},
        show: false,
      },
      helper: {
        show: false,
        browser: "",
        main_show: false,
      },
      pan: {
        scale: 1,
      },
      minimap: {
        treeWidth: 0,
        treeHeight: 0,
        viewWidth: 0,
        viewHeight: 0,
        scrollLeft: 0,
        scrollTop: 0,
        isDragging: false,
        visible: false,
        hideTimer: null,
      },
    };
  },
  computed: {
    customization() {
      return this.$store.state.treeCustomization;
    },
    treeCustomCssVars() {
      return generateTreeCssVars(this.customization);
    },
    treeCanvasClasses() {
      const c = this.customization || {};
      return [
        `bg-detailing-${c.bgDetailing || 'none'}`,
        `canvas-frame-${c.canvasFrame || 'none'}`
      ];
    },
    treeRenderKey() {
      const c = this.customization || {};
      return `${c.hasBox}_${c.boxOrientation}_${c.imageBorderStyle}_${c.boxBorderStyle}_${c.photoRadius}_${c.boxRadius}`;
    },
    
    metadata: {
      get() {
        return Store.state.metadata;
      },
    },
    loading: {
      get() {
        return Store.state.loading;
      },
    },
    images: {
      get() {
        return Store.state.images;
      },
    },
    numOfMembers: {
      get() {
        if (Store.state.allMembers) {
          if(Store.state.allMembers.length == 1){
            // fireworks removed for performance
          }
          return Store.state.allMembers.length;
        }
        return 0;
      },
    },
    tempData: {
      get() {
        if (Store.state.tree && !Store.state.tree.id) {
          return undefined;
        } else if (!Store.state.tree) {
          Store.dispatch("setStepNumber", 1);
        }
        return Store.state.tree;
      },
    },
    view_only: {
      get() {
        return Store.state.view_only;
      },
    },
    is_session: {
      get() {
        return Store.state.is_session;
      },
    },
    errored: {
      get() {
        if (Store.state.error.response) {
          if (Store.state.error.response.status === 403) {
            
            this.openAuthBox();
            Store.dispatch("setMetaData", Store.state.error.response.data[0]);
          }
        }
        return Store.state.error;
      },
    },
    minimapBaseSize() {
      return this.$device && this.$device.mobile ? 80 : 150;
    },
    wrapperStyle() {
      let w = this.minimap.treeWidth * this.pan.scale;
      let h = this.minimap.treeHeight * this.pan.scale;
      return {
        width: w > 0 ? `${w}px` : 'auto',
        height: h > 0 ? `${h}px` : 'auto'
      };
    },
    minimapCanvasStyle() {
      const tw = Math.max(this.minimap.treeWidth, 1);
      const th = Math.max(this.minimap.treeHeight, 1);
      const scale = this.minimapBaseSize / Math.max(tw, th);
      return {
        width: `${Math.max(tw * scale, 16)}px`,
        height: `${Math.max(th * scale, 16)}px`,
        position: "relative",
        backgroundColor: "var(--surface-2)",
        border: "1px solid var(--border-strong)",
        borderRadius: "4px",
        margin: "auto",
        overflow: "hidden",
      };
    },
    minimapViewportStyle() {
      const tw = Math.max(this.minimap.treeWidth, 1);
      const th = Math.max(this.minimap.treeHeight, 1);
      const scale = this.minimapBaseSize / Math.max(tw, th);
      const s = this.pan.scale || 1;
      const viewW = Math.min(this.minimap.viewWidth / s, tw);
      const viewH = Math.min(this.minimap.viewHeight / s, th);
      const maxLeft = Math.max(tw - viewW, 0);
      const maxTop = Math.max(th - viewH, 0);
      const left = Math.min(Math.max(this.minimap.scrollLeft / s, 0), maxLeft);
      const top = Math.min(Math.max(this.minimap.scrollTop / s, 0), maxTop);

      return {
        width: `${Math.max(viewW * scale, 8)}px`,
        height: `${Math.max(viewH * scale, 8)}px`,
        left: `${left * scale}px`,
        top: `${top * scale}px`,
        position: "absolute",
        border: "2px solid var(--primary)",
        backgroundColor: "rgba(37, 99, 235, 0.18)",
        borderRadius: "2px",
        boxSizing: "border-box",
        cursor: "grab",
      };
    },
  },
  watch: {
    loading(val) {
      if (!val) {
        this.$nextTick(() => {
          this.setupObservers();
          this.updateMinimapDimensions();
        });
      }
    },
    "pan.scale"() {
      this.$nextTick(() => {
        this.updateMinimapDimensions();
      });
    },
    treeRenderKey() {
      this.$nextTick(() => {
        setTimeout(() => this.updateMinimapDimensions(), 60);
      });
    },
  },
  mounted() {
    // this.toggleBodyClass("addClass", "mem-spec");

    //To show Helper for Wrong Pinner
    if (localStorage.pinner) {
      this.helper.main_show = true;
    }

    //called after adding a new member
    this.handleUpdateTree = () => {
      const container = this.$refs.treeContainer;
      const savedLeft = container ? container.scrollLeft : 0;
      const savedTop = container ? container.scrollTop : 0;
      Store.dispatch("treeSetup", this.surname).then(() => {
        this.$nextTick(() => {
          const c = this.$refs.treeContainer;
          if (c) {
            c.scrollLeft = savedLeft;
            c.scrollTop = savedTop;
          }
          this.setupObservers();
          this.updateMinimapDimensions();
        });
      });
    };
    this.$root.$on("update-tree", this.handleUpdateTree);

    // Add keyboard listener for zoom in/out keys
    window.addEventListener("keydown", this.handleKeyDown);
    
    this.setupObservers();
    window.addEventListener("resize", this.updateMinimapDimensions);
    setTimeout(() => { this.setupObservers(); this.updateMinimapDimensions(); }, 300);
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("resize", this.updateMinimapDimensions);
    if (this.handleUpdateTree) this.$root.$off("update-tree", this.handleUpdateTree);
    window.removeEventListener("mousemove", this.doMinimapDrag);
    window.removeEventListener("mouseup", this.endMinimapDrag);
    if (this.resizeObserver) this.resizeObserver.disconnect();
  },
  methods: {
    puppyDownload() {
      this.puppyData.loader = true;
      let params = {};
      params.family_id = this.metadata[0]._id;
      params.members = this.numOfMembers;
      // let puppyUrl = ProData.getHostURL() + "/puppy/";
      // axios
      //   .post(puppyUrl, params)
      //   .then(response => {
      //     const link = document.createElement("a");
      //     link.href = "data:image/png;base64,"+response.data;
      //     link.download = `${this.surname}.png`;
      //     link.click();
      //   })
      //   .catch(err => {
      //     console.log(err);
      //   })
      //   .finally(() => {
      //     this.puppyData.loader = false
      //   });
      const exportSurface = document.getElementById("tree-export-surface") || document.querySelector(".puppy-tree");
      if (!exportSurface) {
        this.puppyData.loader = false;
        return;
      }
      const capturePromise = htmlToImage.toPng(exportSurface, {
        backgroundColor: (document.body.classList.contains("theme-dark") ? "#080808" : "#f8fafc"),
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        skipFonts: true,
        cacheBust: false,
        style: {
          margin: "0 auto",
          transform: "none",
        },
        filter: (node) => {
          if (
            node.classList &&
            (node.classList.contains("no-export") ||
             node.classList.contains("first-member-guide") ||
             node.classList.contains("view-controls") ||
             node.classList.contains("minimap-container"))
          ) {
            return false;
          }
          return true;
        },
      });

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Export timed out")), 12000);
      });

      Promise.race([capturePromise, timeoutPromise])
        .then((dataUrl) => {
          try {
            print.postMessage(
              "download--" + this.surname + "--" + dataUrl.split("base64,")[1]
            );
          } catch (error) {
            var link = document.createElement("a");
            link.download = `${this.surname || 'FamilyTree'}.png`;
            link.href = dataUrl;
            link.click();
          }
          this.puppyData.downloaded = true;
          setTimeout(() => {
            this.puppyData.hide = true;
          }, 4000);
          setTimeout(() => {
            this.puppyData.downloaded = false;
            this.puppyData.hide = false;
          }, 6000);
        })
        .catch((err) => {
          console.error("Tree download error:", err);
        })
        .finally(() => {
          this.puppyData.loader = false;
        });
    },
    shareTree() {
      var shareData = {
        type: "share",
        title: `${this.surname.toUpperCase()} Family Tree`,
        text: `Click on the below link to check ${this.surname.toUpperCase()} family tree. You can also open the link in your desktop or laptop browser`,
        url: `https://bloodlineapp.page.link/familytree?surname=${this.surname}`,
      };
      try {
        print.postMessage(`share--${this.surname}`);
      } catch (error) {
        navigator.share(shareData);
      }
    },
    setupObservers() {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
      this.resizeObserver = new ResizeObserver(() => {
        this.updateMinimapDimensions();
      });
      const surface = this.$refs.exportSurface || document.getElementById("tree-export-surface");
      if (surface) this.resizeObserver.observe(surface);
      if (this.$refs.treeContainer) this.resizeObserver.observe(this.$refs.treeContainer);
    },
    onToggleExtend() {
      this.$nextTick(() => {
        this.updateMinimapDimensions();
        setTimeout(() => this.updateMinimapDimensions(), 80);
      });
    },
    updateMinimapDimensions() {
      const surface = this.$refs.exportSurface || document.getElementById("tree-export-surface");
      const container = this.$refs.treeContainer;
      if (surface && container) {
        this.minimap.treeWidth = surface.offsetWidth;
        this.minimap.treeHeight = surface.offsetHeight;
        this.minimap.viewWidth = container.clientWidth;
        this.minimap.viewHeight = container.clientHeight;
        this.updateMinimap();
      }
    },
    updateMinimap() {
      if (this._minimapRaf) return;
      this._minimapRaf = requestAnimationFrame(() => {
        if (this.$refs.treeContainer) {
          this.minimap.scrollLeft = this.$refs.treeContainer.scrollLeft;
          this.minimap.scrollTop = this.$refs.treeContainer.scrollTop;
          this.showMinimap();
        }
        this._minimapRaf = null;
      });
    },
    showMinimap() {
      this.minimap.visible = true;
      this.hideMinimapDelayed();
    },
    hideMinimapDelayed() {
      if (this.minimap.hideTimer) clearTimeout(this.minimap.hideTimer);
      this.minimap.hideTimer = setTimeout(() => {
        if (!this.minimap.isDragging) {
          this.minimap.visible = false;
        }
      }, 1500);
    },
    keepMinimapVisible() {
      if (this.minimap.hideTimer) clearTimeout(this.minimap.hideTimer);
      this.minimap.visible = true;
    },
    setMinimapScroll(e) {
      let maxDim = Math.max(this.minimap.treeWidth, this.minimap.treeHeight, 1);
      let scale = this.minimapBaseSize / maxDim;
      
      let canvasRect = e.currentTarget.closest('.minimap-canvas').getBoundingClientRect();
      let clickX = e.clientX - canvasRect.left;
      let clickY = e.clientY - canvasRect.top;
      
      let treeX = clickX / scale;
      let treeY = clickY / scale;
      
      let scrollLeft = (treeX * this.pan.scale) - (this.minimap.viewWidth / 2);
      let scrollTop = (treeY * this.pan.scale) - (this.minimap.viewHeight / 2);
      
      if (this.$refs.treeContainer) {
        this.$refs.treeContainer.scrollTo({
          left: scrollLeft,
          top: scrollTop,
          behavior: 'instant'
        });
      }
    },
    minimapClick(e) {
      if (!this.minimap.isDragging) {
        this.setMinimapScroll(e);
      }
    },
    startMinimapDrag(e) {
      this.minimap.isDragging = true;
      document.body.style.userSelect = 'none';
      this.keepMinimapVisible();
      this.setMinimapScroll(e);
    },
    doMinimapDrag(e) {
      if (!this.minimap.isDragging) return;
      let canvas = this.$el.querySelector('.minimap-canvas');
      if (canvas) {
        let fakeEvent = {
          clientX: e.clientX,
          clientY: e.clientY,
          currentTarget: { closest: () => canvas }
        };
        this.setMinimapScroll(fakeEvent);
      }
    },
    endMinimapDrag() {
      this.minimap.isDragging = false;
      document.body.style.userSelect = 'auto';
      this.hideMinimapDelayed();
    },
    doZoom(e) {
      if (!e.ctrlKey && !e.metaKey) return; // Only zoom on ctrl+scroll or pinch
      e.preventDefault();
      const zoomSensitivity = 0.005;
      const delta = -e.deltaY * zoomSensitivity;
      const oldScale = this.pan.scale;
      let newScale = oldScale + delta;
      
      if (newScale < 0.2) newScale = 0.2;
      if (newScale > 4) newScale = 4;
      
      this.applyZoom(newScale, e.clientX, e.clientY);
    },
    zoomIn() {
      let newScale = this.pan.scale + 0.2;
      if (newScale > 4) newScale = 4;
      this.applyZoomToCenter(newScale);
    },
    zoomOut() {
      let newScale = this.pan.scale - 0.2;
      if (newScale < 0.2) newScale = 0.2;
      this.applyZoomToCenter(newScale);
    },
    applyZoomToCenter(newScale) {
      const container = this.$refs.treeContainer;
      if (!container) {
        this.pan.scale = newScale;
        return;
      }
      const rect = container.getBoundingClientRect();
      this.applyZoom(newScale, rect.left + rect.width / 2, rect.top + rect.height / 2);
    },
    applyZoom(newScale, clientX, clientY) {
      const container = this.$refs.treeContainer;
      if (!container) return;
      
      const oldScale = this.pan.scale;
      const rect = container.getBoundingClientRect();
      
      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;
      
      const treeX = (container.scrollLeft + mouseX) / oldScale;
      const treeY = (container.scrollTop + mouseY) / oldScale;
      
      this.pan.scale = newScale;
      
      this.$nextTick(() => {
        container.scrollLeft = (treeX * newScale) - mouseX;
        container.scrollTop = (treeY * newScale) - mouseY;
        this.updateMinimapDimensions();
      });
    },
    handleKeyDown(e) {
      // Ignore if user is typing in an input or textarea
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        this.zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        this.zoomOut();
      }
    },
    // Called when a node is clicked
    toggleHelper: function () {
      this.helper.show = !this.helper.show;

      let nAgt = navigator.userAgent;
      let browserName = navigator.appName;

      if (nAgt.indexOf("Opera") != -1) {
        browserName = "Opera";
      } else if (nAgt.indexOf("MSIE") != -1) {
        browserName = "Microsoft Internet Explorer";
      } else if (nAgt.indexOf("Chrome") != -1) {
        browserName = "Chrome";
      } else if (nAgt.indexOf("Safari") != -1) {
        browserName = "Safari";
      } else if (nAgt.indexOf("Firefox") != -1) {
        browserName = "Firefox";
      } else {
        browserName = "your";
      }

      this.helper.browser = browserName;
    },
    openAuthBox: function () {
      this.authModal.show = true;
      this.authModal.payload.surname =
        Store.state.error.response.data[0].surname;
    },
    clickNode: function (node) {
      if (node.data.mate || node.isMate) {
        this.$router.push({
          name: "MemberData",
          params: { member: node.data.id },
          query: { hasMate: true },
        });
      } else {
        this.$router.push({
          name: "MemberData",
          params: { member: node.data.id },
        });
      }
    },

    toggleBodyClass(addRemoveClass, className) {
      const el = document.body;
      if (addRemoveClass === "addClass") {
        el.classList.add(className);
      } else {
        el.classList.remove(className);
      }
    },
    //handling sessions
    validate() {
      this.vloading = true;
      let sessionUrl = ProData.getHostURL() + "/sessions/";
      let params = {};
      params.pin = this.cookey;
      params.surname = this.surname;
      axios
        .post(sessionUrl, params)
        .then((res) => {
          let sessData = {};
          sessData.status = true;
          sessData.surname = params.surname;
          sessData.view_only = res.data && res.data.view_only;
          Store.commit("setSession", sessData);
          this.authModal.show = false;
          Store.dispatch("treeSetup", params.surname);
          this.vloading = false;
        })
        .catch((err) => {
          this.retry = true;
          console.log(err);
        })
        .finally(() => {
          this.vloading = false;
        });
    },

    //Dual page calling function
    dualPage(type) {
      if (this.$device.mobile) {
        this.toggleBodyClass("addClass", "mem-spec");
      }
      this.dualPageData.showDualPage = true;
      this.dualPageData.reference = type;
    },

    dualPageClosed() {
      if (this.$device.mobile) {
        this.toggleBodyClass("removeClass", "mem-spec");
      }
      this.dualPageData.showDualPage = false;
    },
  },
};
</script>

<style>
.o-auto {
  overflow: auto;
}

#app {
  text-align: center;
  color: var(--text);
  margin-top: 0;
  background: transparent;
  height: 100%;
  overflow: hidden;
  position: relative;
}

#app .name {
  font-weight: 600;
  color: var(--text);
}

a:hover {
  text-decoration: none !important;
}

/* Empty State */
.tree-empty-state-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 140px);
  padding: 24px 16px;
}

.empty-state-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 36px 28px;
  max-width: 420px;
  width: 100%;
  text-align: center;
}

.empty-icon-circle {
  width: 56px;
  height: 56px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
}

.empty-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 8px;
}

.empty-subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0 0 24px;
}

.empty-action-wrap {
  display: flex;
  justify-content: center;
}

.empty-add-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 24px;
  border-radius: 8px;
  border: none;
  background: var(--primary);
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.empty-add-btn:hover {
  background: var(--primary-hover);
}

.empty-key-box {
  width: 100%;
}

.key-card {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 14px;
  text-align: left;
}

.key-label {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 8px;
  display: block;
}

.key-input-row {
  display: flex;
  gap: 8px;
}

.key-field {
  flex: 1;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  color: var(--text);
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  letter-spacing: 4px;
  padding: 8px 12px;
  outline: none;
}

.key-field:focus {
  border-color: var(--primary);
}

.key-submit-btn {
  background: var(--primary);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-weight: 600;
  cursor: pointer;
}

.key-submit-btn.retry-btn {
  background: var(--danger);
}

/* First member hint */
.first-member-guide {
  margin-top: 12px;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  user-select: none;
}

.guide-arrow-box {
  margin-bottom: 4px;
}

.guide-arrow-icon {
  font-size: 24px;
  color: var(--primary);
}

.guide-prompt-pill {
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  padding: 8px 16px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
}

/* Tree container */
.tree-pan-zoom-container {
  width: 100%;
  max-width: 100%;
  height: calc(100vh - 102px);
  overflow: auto;
  position: relative;
  text-align: center;
  scroll-behavior: auto !important;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}
.tree-pan-zoom-container::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.tree-pan-zoom-container::-webkit-scrollbar-track {
  background: transparent;
}
.tree-pan-zoom-container::-webkit-scrollbar-thumb {
  background: var(--border-strong);
  border-radius: 99px;
}

.tree-wrapper {
  display: inline-block;
  margin: 0 auto;
  text-align: left;
  vertical-align: top;
}

.tree-canvas {
  transform-origin: top left;
  display: inline-block;
  min-width: max-content;
  margin: 0;
}

.tree-export-surface {
  display: inline-block;
  min-width: 100%;
  box-sizing: border-box;
  background: transparent;
  position: relative;
  padding: 10px 40px 60px;
}

/* Simple flat background patterns */
.tree-export-surface.bg-detailing-none {
  background-image: none;
}
.tree-export-surface.bg-detailing-dots,
.tree-export-surface.bg-detailing-subtle-dots {
  background-image: radial-gradient(var(--border-strong) 1px, transparent 1px);
  background-size: 24px 24px;
}
.tree-export-surface.bg-detailing-grid,
.tree-export-surface.bg-detailing-blueprint-grid {
  background-size: 28px 28px;
  background-color: var(--bg);
  outline: 1px solid var(--border);
}

/* Simple Canvas Frames */
.canvas-frame-overlay {
  position: absolute;
  inset: 12px;
  pointer-events: none;
  z-index: 1;
}
.frame-corner {
  display: none;
}
.frame-type-ornate-gold,
.frame-type-heritage-filigree,
.frame-type-art-deco,
.frame-type-mahogany-wood {
  border: 2px solid var(--border-strong);
  border-radius: 8px;
}
.frame-type-heritage-filigree {
  border-style: double;
  border-width: 4px;
}
.frame-type-art-deco {
  border-color: var(--primary);
}
.frame-type-mahogany-wood {
  border-width: 6px;
}

/* Action buttons (flat, uniform) */
.download-tree-btn,
.customize-tree-btn,
.bottombtn {
  position: fixed;
  z-index: 11;
  background: var(--surface) !important;
  color: var(--text) !important;
  border: 1px solid var(--border-strong) !important;
  border-radius: 10px !important;
  height: 44px;
  width: 44px;
  padding: 0 !important;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 18px;
  cursor: pointer;
}
.download-tree-btn {
  right: 22px;
  top: 80px;
}
.customize-tree-btn {
  right: 22px;
  top: 132px;
}
.share-tree-btn-wrap {
  position: fixed;
  right: 22px;
  top: 184px;
  z-index: 11;
}
.bottombtn {
  bottom: 56px;
  left: 16px;
  background: var(--primary) !important;
  color: #ffffff !important;
  border-color: var(--primary) !important;
}
.download-tree-btn:hover,
.customize-tree-btn:hover {
  border-color: var(--primary) !important;
  color: var(--primary) !important;
}

.view-controls {
  position: fixed;
  right: 22px;
  bottom: 52px;
  z-index: 11;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.view-control-btn {
  padding: 0 !important;
  width: 40px !important;
  height: 40px !important;
  border-radius: 8px !important;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--surface) !important;
  border: 1px solid var(--border-strong) !important;
  color: var(--text) !important;
  font-size: 16px;
  cursor: pointer;
}
.view-control-btn:hover {
  border-color: var(--primary) !important;
  color: var(--primary) !important;
}

.minimap-container {
  position: fixed;
  bottom: 56px;
  right: 68px;
  width: 160px;
  height: 160px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  z-index: 10;
  display: flex;
  justify-content: center;
  align-items: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
}
.minimap-container.minimap-visible {
  opacity: 1;
  pointer-events: auto;
}
@media (max-width: 768px) {
  .minimap-container {
    width: 100px;
    height: 100px;
    right: 64px;
  }
}

.download-msg,
.download-tree-pic-body {
  display: flex;
  align-items: center;
  justify-content: center;
}
.download-msg {
  background: var(--primary);
  transition: opacity 0.2s ease;
  height: 30px;
  border-radius: 6px;
  color: #ffffff;
  font-size: 13px !important;
  padding: 0 12px;
}

.foot {
  position: fixed;
  left: 0;
  bottom: 0;
  width: 100%;
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding: 8px;
  color: var(--text-subtle);
  font-size: 12px;
  text-align: center;
  z-index: 10;
}
.foot p {
  margin: 0;
}
.foot a {
  color: var(--primary) !important;
  margin: 0 0.25em;
}

.f-21 { font-size: 21px; }
.f-31 { font-size: 31px; }
.f-26 { font-size: 26px; }
.f-1 { flex: 1; }
.flexy { display: flex; align-items: center; }
.table-data { color: var(--text); }
.fam-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 80%;
  color: var(--danger);
}
#wrapper {
  width: 100%;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vsm--mobile-bg {
  background: var(--surface) !important;
}
.vsm--link_hover > i {
  background-color: transparent !important;
}

@media (max-width: 768px) {
  .tree-export-surface {
    padding: 16px 16px 60px !important;
  }
}
</style>
