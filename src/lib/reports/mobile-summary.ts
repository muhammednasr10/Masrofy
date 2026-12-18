/** On small screens, primary report bodies stay collapsed until expanded. */
export function shouldExpandReportDetails(isCompactViewport: boolean, userExpanded: boolean) {
  if (!isCompactViewport) {
    return true;
  }
  return userExpanded;
}
