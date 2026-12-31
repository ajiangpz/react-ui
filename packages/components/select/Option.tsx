import React, { useEffect, useMemo } from "react";
import classNames from "classnames";
import { isNumber, isString, get } from "lodash-es";

import useConfig from "../hooks/useConfig";
import useDomRefCallback from "../hooks/useDomRefCallback";

import { StyledProps } from "../common";
import { SelectValue, TdOptionProps, TdSelectProps, SelectKeysType, SelectOption } from "./type";

export interface SelectOptionProps
  extends StyledProps, TdOptionProps, Pick<TdSelectProps, "size" | "multiple" | "max"> {
  selectedValue?: SelectValue;
  children?: React.ReactNode;
  onSelect?: (
    value: string | number,
    context: {
      label?: string;
      selected?: boolean;
      event: React.MouseEvent<HTMLLIElement>;
      restData?: Record<string, unknown>;
    }
  ) => void;
  onCheckAllChange?: (checkAll: boolean, e: React.MouseEvent<HTMLLIElement>) => void;
  restData?: Record<string, unknown>;
  keys?: SelectKeysType;
  optionLength?: number;
  isVirtual?: boolean;
  onRowMounted?: (rowData: { ref: HTMLElement; data: SelectOption }) => void;
}

const componentType = "select";

const Option: React.FC<SelectOptionProps> = (props) => {
  const {
    disabled: propDisabled,
    label: propLabel,
    title: propTitle,
    selectedValue,
    checkAll,
    multiple,
    size,
    max,
    keys,
    value,
    onSelect,
    children,
    content,
    restData,
    style,
    className,
    isVirtual
  } = props;
  let selected: boolean;
  let indeterminate: boolean;
  const label = propLabel || value;

  const titleContent = useMemo(() => {
    // 外部设置 props，说明希望受控
    const controlledTitle = Reflect.has(props, "title");
    if (controlledTitle) return propTitle;
    if (typeof label === "string") return label;
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propTitle, label]);
  const { classPrefix } = useConfig();
  // 使用斜八角动画
  const [optionRef, setRefCurrent] = useDomRefCallback();

  useEffect(() => {
    if (isVirtual && optionRef) {
      props.onRowMounted?.({
        ref: optionRef,
        data: props
      });
    }
    // eslint-disable-next-line
  }, [isVirtual, optionRef]);

  // 处理单选场景
  if (!multiple) {
    selected =
      isNumber(selectedValue) || isString(selectedValue)
        ? value === selectedValue
        : value === get(selectedValue, keys?.value || "value");
  }

  // 处理多选场景
  if (multiple && Array.isArray(selectedValue)) {
    selected = selectedValue.some((item) => {
      if (isNumber(item) || isString(item)) {
        // 如果非 object 类型
        return item === value;
      }
      return get(item, keys?.value || "value") === value;
    });
    if (props.checkAll) {
      selected = selectedValue.length === props.optionLength;
      indeterminate = selectedValue.length > 0 && !selected;
    }
  }

  // At capacity, existing selections must remain removable.
  const disabled = !!(
    propDisabled ||
    (!checkAll && !selected && multiple && Array.isArray(selectedValue) && max && selectedValue.length >= max)
  );

  const handleSelect = (event: React.MouseEvent<HTMLLIElement>) => {
    if (!disabled && !checkAll) {
      if (value !== undefined && value !== null && value !== "")
        onSelect?.(value, { label: String(label), selected, event, restData });
    }
    if (checkAll && !disabled) {
      props.onCheckAllChange?.(selected, event);
    }
  };

  const renderItem = (children: React.ReactNode) => {
    if (multiple) {
      return (
        <label
          className={classNames(`${classPrefix}-checkbox`, {
            [`${classPrefix}-is-indeterminate`]: indeterminate,
            [`${classPrefix}-is-disabled`]: disabled,
            [`${classPrefix}-is-checked`]: selected
          })}
          title={titleContent}
          onClick={(event) => {
            // Label activation forwards a second click to the input. Only that
            // click should reach the option, including keyboard activation.
            if (!(event.target instanceof HTMLInputElement)) event.stopPropagation();
          }}
        >
          <input
            type="checkbox"
            className={classNames(`${classPrefix}-checkbox__former`)}
            value=""
            checked={!!selected}
            aria-checked={indeterminate ? "mixed" : !!selected}
            disabled={disabled}
            readOnly
          />
          <span className={classNames(`${classPrefix}-checkbox__input`)}></span>
          <span className={classNames(`${classPrefix}-checkbox__label`)}>{children || content || label}</span>
        </label>
      );
    }
    return <span title={titleContent}>{children || content || label}</span>;
  };

  return (
    <li
      className={classNames(className, `${classPrefix}-${componentType}-option`, {
        [`${classPrefix}-is-disabled`]: disabled,
        [`${classPrefix}-is-selected`]: selected,
        [`${classPrefix}-size-s`]: size === "small",
        [`${classPrefix}-size-l`]: size === "large"
      })}
      key={value}
      onClick={handleSelect}
      ref={setRefCurrent}
      style={style}
    >
      {renderItem(children)}
    </li>
  );
};

export default Option;
