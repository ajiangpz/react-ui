// 显式选择中文语言包时才注册日期格式，普通组件只读取默认文案。
import "dayjs/locale/zh-cn";
import zhCN from "../global-config/locale/zh_CN";
import { GlobalConfigProvider } from "../config-provider/type";

// 需要 GlobalConfigProvider 保证数据类型正确
export default zhCN as unknown as GlobalConfigProvider;
