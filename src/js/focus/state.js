let isFocusActive = false;
let isClosing = false;
let focusData = null;

export function getIsFocusActive() {
  return isFocusActive;
}

export function setIsFocusActive(val) {
  isFocusActive = val;
}

export function getIsClosing() {
  return isClosing;
}

export function setIsClosing(val) {
  isClosing = val;
}

export function getFocusData() {
  return focusData;
}

export function setFocusData(data) {
  focusData = data;
}
