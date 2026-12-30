<template>
  <table v-if="treeData.name" class="puppy-tree">
    <tr>
      <td
        :colspan="treeData.children ? treeData.children.length * 2 : 1"
        :class="{
          parentLevel: treeData.children,
          extend: treeData.children && treeData.extend,
        }"
      >
        <center>
          <div
            :class="{ node: true, hasMate: treeData.mate }"
            class="tree-node-group"
          >
            <div v-if="treeData.way_point_node" class="crown-man">
              <!-- <i class="icofont-crown"></i> -->
            </div>

            <!-- Main Member -->
            <div
              :data-member-id="treeData.id"
              :class="['person', `person-${cardStyle}`, { 'is-waypoint': treeData.way_point_node, 'is-viewer': isViewer(treeData.id) }]"
              @click="$emit('click-node', { data: treeData, isMate: false })"
            >
              <span v-if="isViewer(treeData.id)" class="viewer-node-badge no-export">You</span>
              <!-- 1. FADE BOX -->
              <div v-if="cardStyle === 'fade-box'" class="card-box fade-box-inner" :class="[boxBorderClass, { 'avat-exit': treeData.way_point_node }]">
                <div class="fade-photo-wrap" :class="imageBorderClass">
                  <img :src="getImgUrl(treeData.image_url)" alt="Bloodline User" class="fade-photo-img" />
                  <div class="photo-fade-mask"></div>
                </div>
                <div class="fade-box-content">
                  <div class="name fade-name">{{ treeData.name }}</div>
                </div>
                <i class="icofont-long-arrow-left object" v-if="treeData.way_point_node"></i>
              </div>

              <!-- 2. SIDE FADE BOX -->
              <div v-else-if="cardStyle === 'side-box'" class="card-box side-box-inner" :class="[boxBorderClass, { 'avat-exit': treeData.way_point_node }]">
                <div class="side-photo-wrap" :class="imageBorderClass">
                  <img :src="getImgUrl(treeData.image_url)" alt="Bloodline User" class="side-photo-img" />
                  <div class="side-photo-fade-mask"></div>
                </div>
                <div class="side-box-content">
                  <div class="name side-name">{{ treeData.name }}</div>
                </div>
                <i class="icofont-long-arrow-left object" v-if="treeData.way_point_node"></i>
              </div>

              <!-- 3. FRAME BOX -->
              <div v-else-if="cardStyle === 'frame-box'" class="card-box frame-box-inner" :class="[boxBorderClass, { 'avat-exit': treeData.way_point_node }]">
                <div class="frame-photo-wrap" :class="imageBorderClass">
                  <img :src="getImgUrl(treeData.image_url)" alt="Bloodline User" class="frame-photo-img" />
                </div>
                <div class="frame-name-badge">
                  <div class="name frame-name">{{ treeData.name }}</div>
                </div>
                <i class="icofont-long-arrow-left object" v-if="treeData.way_point_node"></i>
              </div>

              <!-- 4. CLASSIC (Original) -->
              <div v-else class="classic-node-inner">
                <div class="avat" :class="[imageBorderClass, { 'avat-exit': treeData.way_point_node }]">
                  <img :src="getImgUrl(treeData.image_url)" alt="Bloodline User" />
                </div>
                <div class="name">{{ treeData.name }}</div>
                <i class="icofont-long-arrow-left object" v-if="treeData.way_point_node"></i>
              </div>
            </div>

            <!-- Mate / Spouse -->
            <div v-if="treeData.mate" class="mates-group">
              <div
                :data-member-id="mate.id"
                :class="['person', 'mate', `person-${cardStyle}`, { 'is-viewer': isViewer(mate.id) }]"
                @click="
                  $emit('click-node', {
                    data: treeData.mate[index],
                    isMate: true,
                  })
                "
                v-for="(mate, index) in treeData.mate"
                :key="index"
              >
                <span v-if="isViewer(mate.id)" class="viewer-node-badge no-export">You</span>
                <!-- 1. FADE BOX (Mate) -->
                <div v-if="cardStyle === 'fade-box'" class="card-box fade-box-inner mate-box" :class="boxBorderClass">
                  <div class="fade-photo-wrap" :class="imageBorderClass">
                    <img :src="getImgUrl(mate.image_url)" alt="Bloodline User" class="fade-photo-img" />
                    <div class="photo-fade-mask"></div>
                  </div>
                  <div class="fade-box-content">
                    <div class="name fade-name">{{ mate.name }}</div>
                  </div>
                </div>

                <!-- 2. SIDE FADE BOX (Mate) -->
                <div v-else-if="cardStyle === 'side-box'" class="card-box side-box-inner mate-box" :class="boxBorderClass">
                  <div class="side-photo-wrap" :class="imageBorderClass">
                    <img :src="getImgUrl(mate.image_url)" alt="Bloodline User" class="side-photo-img" />
                    <div class="side-photo-fade-mask"></div>
                  </div>
                  <div class="side-box-content">
                    <div class="name side-name">{{ mate.name }}</div>
                  </div>
                </div>

                <!-- 3. FRAME BOX (Mate) -->
                <div v-else-if="cardStyle === 'frame-box'" class="card-box frame-box-inner mate-box" :class="boxBorderClass">
                  <div class="frame-photo-wrap" :class="imageBorderClass">
                    <img :src="getImgUrl(mate.image_url)" alt="Bloodline User" class="frame-photo-img" />
                  </div>
                  <div class="frame-name-badge">
                    <div class="name frame-name">{{ mate.name }}</div>
                  </div>
                </div>

                <!-- 4. CLASSIC (Mate) -->
                <div v-else class="classic-node-inner">
                  <div class="avat green-circle" :class="imageBorderClass">
                    <img :src="getImgUrl(mate.image_url)" alt="Bloodline User" />
                  </div>
                  <div class="name">{{ mate.name }}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="extend_handle" v-if="treeData.children" @click="toggleExtend(treeData)"></div>
        </center>
      </td>
    </tr>
    <tr v-if="treeData.children && treeData.extend">
      <td
        v-for="(children, index) in treeData.children"
        :key="index"
        colspan="2"
        class="childLevel"
      >
        <center>
          <TreeChart
            :key="cardStyle + '_' + imageBorderClass + '_' + boxBorderClass"
            :json="children"
            :images="img"
            @click-node="$emit('click-node', $event)"
            @toggle-extend="$emit('toggle-extend', $event)"
          />
        </center>
      </td>
    </tr>
  </table>
</template>

<script>
function getNodeStateKey(route) {
  const surname = (route && route.params && route.params.id) || "default";
  return "bl_tree_nodes_" + surname;
}

function loadNodeStates(route) {
  try {
    return JSON.parse(sessionStorage.getItem(getNodeStateKey(route)) || "{}");
  } catch (e) {
    return {};
  }
}

function saveNodeState(route, id, isExtended) {
  if (!id) return;
  try {
    const key = getNodeStateKey(route);
    const map = loadNodeStates(route);
    map[id] = !!isExtended;
    sessionStorage.setItem(key, JSON.stringify(map));
  } catch (e) {
    // ignore storage errors
  }
}

export default {
  name: "TreeChart",
  props: ["json", "images"],

  data() {
    return {
      treeData: {},
      num: 1,
      img: this.images
    };
  },
  computed: {
    cardStyle() {
      const c = this.$store && this.$store.state.treeCustomization;
      if (!c || !c.hasBox) return "classic";
      return c.boxOrientation === "horizontal" ? "side-box" : "fade-box";
    },
    imageBorderClass() {
      const style =
        (this.$store &&
          this.$store.state.treeCustomization &&
          this.$store.state.treeCustomization.imageBorderStyle) ||
        "clean";
      return `img-border-${style}`;
    },
    boxBorderClass() {
      const style =
        (this.$store &&
          this.$store.state.treeCustomization &&
          this.$store.state.treeCustomization.boxBorderStyle) ||
        "clean";
      return `box-border-${style}`;
    },
    viewerId() {
      return (this.$store && this.$store.getters && this.$store.getters.getViewerId) || null;
    },
  },
  watch: {
    images: {
      immediate: true,
      handler(newImgs) {
        if (newImgs) {
          this.img = newImgs;
        }
      }
    },
    json: {
      handler: function(Props) {
        const savedStates = loadNodeStates(this.$route);
        const imgs = this.img || this.images || {};
        const extendKey = jsonData => {
          if (imgs && jsonData.id) {
            if (imgs[jsonData.id]) jsonData.image_url = imgs[jsonData.id];
            if (jsonData.mate) {
              for (let mate of jsonData.mate) {
                if (imgs[mate.id]) mate.image_url = imgs[mate.id];
              }
            }
          }
          if (jsonData.id && Object.prototype.hasOwnProperty.call(savedStates, jsonData.id)) {
            jsonData.extend = !!savedStates[jsonData.id];
          } else {
            jsonData.extend = jsonData.extend === void 0 ? true : !!jsonData.extend;
          }
          if (Array.isArray(jsonData.children)) {
            jsonData.children.forEach(c => {
              extendKey(c);
            });
          }
          return jsonData;
        };
        if (Props) {
          this.treeData = extendKey(Props);
        }
      },
      immediate: true,
      deep: true
    }
  },
  methods: {
    getImgUrl(imageUrl) {
      if (imageUrl) {
        if (imageUrl.startsWith("data:") || imageUrl.startsWith("http")) {
          return imageUrl;
        }
        return "data:image/png;base64, " + imageUrl;
      }
      return require("@/assets/dp.png");
    },
    toggleExtend: function(treeData) {
      treeData.extend = !treeData.extend;
      saveNodeState(this.$route, treeData.id, treeData.extend);
      this.$forceUpdate();
      this.$emit("toggle-extend", { id: treeData.id, extend: treeData.extend });
    },
    isViewer(id) {
      return !!this.viewerId && id !== null && id !== undefined && String(id) === String(this.viewerId);
    }
  }
};
</script>

<style scoped>
.icofont-long-arrow-left {
  color: var(--danger) !important;
  font-size: 32px;
  top: -80px;
  margin-left: -140px;
}
.object {
  position: relative;
  color: var(--text-subtle);
}
.avat-exit {
  width: 5em !important;
  height: 5em !important;
  border: 2px solid var(--danger) !important;
}
.crown-man {
  transform: rotate(-50deg);
  margin-left: -88px;
  font-size: 36px;
  position: absolute;
  z-index: 10;
  margin-top: -28px;
  color: var(--primary);
}
.red-circle {
  border: 2px solid var(--danger) !important;
}
.green-circle {
  border: 2px solid var(--primary) !important;
}
table {
  border-collapse: separate !important;
  border-spacing: 0 !important;
  margin: 0 auto !important;
  width: auto !important;
}
td {
  position: relative;
  vertical-align: top;
  padding: 0 var(--tree-node-h-gap, 18px) var(--tree-node-v-gap, 48px) var(--tree-node-h-gap, 18px);
  text-align: center;
}

.extend_handle {
  position: absolute;
  left: 50%;
  bottom: 20px;
  width: 22px;
  height: 22px;
  margin-left: 5px;
  transform: translate3d(-15px, 0, 0);
  cursor: pointer;
  z-index: 5;
}
.extend_handle:before {
  content: "";
  display: block;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: var(--tree-connector-width, 2px) solid;
  border-color: var(--border-strong) var(--border-strong) transparent transparent;
  transform: rotateZ(135deg);
  transform-origin: 50% 50% 0;
  transition: transform 0.15s ease, border-color 0.15s ease;
}
.extend_handle:hover:before {
  border-color: var(--primary) var(--primary) transparent transparent;
}
.extend .extend_handle:before {
  transform: rotateZ(-45deg);
}

.extend::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 15px;
  height: 15px;
  border-left: var(--tree-connector-width, 2px) solid var(--border-strong);
  transform: translate3d(-1px, 0, 0);
}

.childLevel::before {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 100%;
  height: 15px;
  border-left: var(--tree-connector-width, 2px) solid var(--border-strong);
  transform: translate3d(-1px, 0, 0);
}
.childLevel::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: -15px;
  border-top: var(--tree-connector-width, 2px) solid var(--border-strong);
}
.childLevel:first-child:before,
.childLevel:last-child:before {
  display: none;
}
.childLevel:first-child:after {
  left: 50%;
  height: 15px;
  border: var(--tree-connector-width, 2px) solid;
  border-color: var(--border-strong) transparent transparent var(--border-strong);
  border-radius: 10px 0 0 0;
  transform: translate3d(1px, 0, 0);
}
.childLevel:last-child:after {
  right: 50%;
  height: 15px;
  border: var(--tree-connector-width, 2px) solid;
  border-color: var(--border-strong) var(--border-strong) transparent transparent;
  border-radius: 0 10px 0 0;
  transform: translate3d(-1px, 0, 0);
}
.childLevel:first-child.childLevel:last-child::after {
  left: auto;
  border-radius: 0;
  border-color: transparent var(--border-strong) transparent transparent;
  transform: translate3d(1px, 0, 0);
}

.node {
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: flex-start;
  width: auto;
  box-sizing: border-box;
  text-align: center;
}

.mates-group {
  display: inline-flex;
  align-items: flex-start;
  margin-left: var(--tree-mate-gap, 20px);
  gap: var(--tree-mate-gap, 20px);
}

.person {
  position: relative;
  display: inline-block;
  z-index: 2;
  width: var(--tree-card-width, 100px);
  cursor: pointer;
}
.person:hover .card-box,
.person:hover .avat {
  border-color: var(--primary) !important;
}

.viewer-node-badge {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--primary);
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  line-height: 1.2;
  white-space: nowrap;
  z-index: 6;
  pointer-events: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
}

.person.is-viewer .card-box {
  background: var(--primary-soft) !important;
  border: 2px solid var(--primary) !important;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.24) !important;
}

.person.is-viewer .fade-photo-wrap,
.person.is-viewer .side-photo-wrap,
.person.is-viewer .frame-photo-wrap,
.person.is-viewer .classic-node-inner .avat {
  border: 2.5px solid var(--primary) !important;
}

.person.is-viewer .classic-node-inner .avat {
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.28) !important;
}

.person.is-viewer .name {
  color: var(--primary) !important;
}

.card-box {
  background: var(--surface);
  border-radius: var(--tree-box-radius, 10px);
  padding: 10px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  overflow: hidden;
  width: 100%;
  transition: border-color 0.15s ease;
}

.fade-photo-wrap,
.side-photo-wrap,
.frame-photo-wrap,
.avat {
  border-radius: var(--tree-photo-radius, 50%) !important;
  box-sizing: border-box;
  overflow: hidden;
  position: relative;
}

.fade-box-inner {
  padding-top: 10px;
  padding-bottom: 10px;
}
.fade-photo-wrap {
  width: var(--tree-photo-size, 60px);
  height: var(--tree-photo-size, 60px);
  margin: 0 auto 6px;
  background: var(--surface-2);
}
.fade-photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
}
.photo-fade-mask,
.side-photo-fade-mask {
  display: none;
}
.fade-box-content {
  width: 100%;
  text-align: center;
  z-index: 2;
  padding: 0 4px;
}
.fade-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text) !important;
  line-height: 1.3;
  margin: 0;
  white-space: normal;
  word-break: break-word;
  max-width: 100%;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.side-box-inner {
  flex-direction: row;
  padding: 8px 10px;
  gap: 10px;
  text-align: left;
}
.side-photo-wrap {
  width: var(--tree-photo-size, 52px);
  height: var(--tree-photo-size, 52px);
  flex-shrink: 0;
  background: var(--surface-2);
}
.side-photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
}
.side-box-content {
  flex: 1;
  min-width: 0;
}
.side-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text) !important;
  line-height: 1.3;
  white-space: normal;
  word-break: break-word;
}

.frame-box-inner {
  padding: 10px;
}
.frame-photo-wrap {
  width: var(--tree-photo-size, 60px);
  height: var(--tree-photo-size, 60px);
  margin-bottom: 6px;
  background: var(--surface-2);
}
.frame-photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
}
.frame-name-badge {
  background: var(--surface-2);
  border-radius: 6px;
  padding: 3px 8px;
  width: 100%;
}
.frame-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text) !important;
  line-height: 1.3;
}

.classic-node-inner {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.classic-node-inner .avat {
  display: block;
  width: var(--tree-photo-size, 60px);
  height: var(--tree-photo-size, 60px);
  margin: auto;
  background: var(--surface-2);
}
.classic-node-inner .avat img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
}
.classic-node-inner .name {
  min-height: 1.8em;
  line-height: 1.3em;
  padding-top: 6px;
  width: 100%;
  color: var(--text);
  font-weight: 600;
  font-size: 13px;
  word-break: break-word;
}

/* Flat image borders */
.img-border-glow,
.img-border-clean,
.img-border-gold {
  border: 1.5px solid var(--border-strong) !important;
}
.img-border-double {
  border: 3px double var(--border-strong) !important;
}
.img-border-dashed {
  border: 1.5px dashed var(--primary) !important;
}
.img-border-none {
  border: none !important;
}

/* Flat box borders */
.box-border-glow,
.box-border-clean,
.box-border-gold {
  border: 1px solid var(--border) !important;
}
.box-border-double {
  border: 3px double var(--border-strong) !important;
}
.box-border-dashed {
  border: 1px dashed var(--primary) !important;
}
.box-border-none {
  border: none !important;
}

/* Mate connector line */
.node.hasMate::after {
  content: "";
  position: absolute;
  left: 20%;
  right: 20%;
  top: var(--tree-mate-line-top, 35px);
  border-top: var(--tree-connector-width, 2px) solid var(--border-strong);
  z-index: 1;
}

.landscape {
  transform: translate(-100%, 0) rotate(-90deg);
  transform-origin: 100% 0;
}
.landscape .node {
  text-align: left;
  height: 8em;
  width: 8em;
}
.landscape .person {
  position: relative;
  transform: rotate(90deg);
  padding-left: 4.5em;
  height: 4em;
  top: 4em;
  left: -1em;
}
.landscape .person .avat {
  position: absolute;
  left: 0;
}
.landscape .person .name {
  height: 4em;
  line-height: 4em;
}
</style>
