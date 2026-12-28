// Native map wrapper — re-exports react-native-maps unchanged.
// Metro resolves VanMap.web.js instead on web/SSR, where
// react-native-maps cannot load (it uses native codegen APIs that
// react-native-web does not provide).
export { default, Marker, UrlTile } from "react-native-maps";
