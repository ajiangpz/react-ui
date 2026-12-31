import { createContext } from "react";
import { GlobalConfigProvider } from "./type";
import Icon from "@tendaui/icons";
import zhCN from "../global-config/locale/zh_CN";

export const defaultClassPrefix = "t";
const defaultLocale = zhCN as unknown as GlobalConfigProvider;

export const defaultGlobalConfig: GlobalConfigProvider = {
  classPrefix: defaultClassPrefix,
  direction: "ltr",
  attach: null,
  form: {},
  icon: {} as Record<string, typeof Icon>,
  isContextEffectPlugin: false,
  ...defaultLocale
};

export const defaultContext = {
  globalConfig: defaultGlobalConfig
};

export type Config = typeof defaultContext;

const ConfigContext = createContext(defaultContext);
export default ConfigContext;
export type Locale = typeof defaultLocale;
