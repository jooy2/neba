import{j as r}from"./jsx-runtime.BjG_zV1W.js";import{r as p}from"./index.CKsxLMuf.js";import{Select as e}from"./Select.BTXkz24n.js";import{C as a}from"./CodeBlock.Bcc3t0Dn.js";import"./icons.CzqA0HrL.js";import"./sizer.CH8riSYa.js";import"./styles.O3hAFh47.js";import"./defaults.B6iMc8JS.js";import"./notch.DOfV6mVp.js";import"./FieldDescription.OwMbm25c.js";import"./useRegisterFieldControl.Cgnk_hax.js";import"./useRenderElement.C_8R90y1.js";import"./useIsoLayoutEffect.CwN9JWlK.js";import"./useStableCallback.tuHoaj-M.js";import"./formatErrorMessage.B1yh3Hc8.js";import"./useBaseUiId.C4-2ooGP.js";import"./useId.CLRHhoVQ.js";import"./useLabel.CXlc-C5m.js";import"./shadowDom.DNabCUPN.js";import"./useRegisteredLabelId.CGhRxaOg.js";import"./resolveRenderedId.PhGrtiFA.js";import"./FieldItemContext.mymgLWVU.js";import"./FieldError.DaGy3Nvx.js";import"./useFieldValidation.Btepyxpd.js";import"./useTimeout.BhYHsITG.js";import"./useOnMount.CRQBkTie.js";import"./useOpenChangeComplete.plubhtj2.js";import"./index.DKXYHc88.js";import"./useAnimationFrame.CzdqqT5d.js";import"./getFiniteAnimations.DkqK7be7.js";import"./stateAttributesMapping.DqawBeMT.js";import"./useTransitionStatus.obz1i54T.js";import"./glow.D2kcsHwd.js";import"./fieldset.raI59fvP.js";import"./useCompositeListItem.BkY5oRM8.js";import"./reason-parts.BrSwTQDG.js";import"./getHiddenInputType.D3wmEb98.js";import"./areArraysEqual.DROtyGZu.js";import"./serializeValue.B8e3iXO-.js";import"./popupStoreUtils.DrcP6TwE.js";import"./useUnmountAfterClose.D0eEklm-.js";import"./addEventListener.C7Nm7Zds.js";import"./FloatingPortal.BNwUnUAV.js";import"./visuallyHidden.DFQljQqv.js";import"./os.DaTcvaYW.js";import"./shared.BwuzQDa5.js";import"./engine.B18q_cct.js";import"./listIndex.D8Ejjnd5.js";import"./isElementDisabled.CwHw_lZC.js";import"./event.Bl7k9FRq.js";import"./env.C3dPHKt2.js";import"./element.Cv7qONlw.js";import"./useButton.DhnAAAXo.js";import"./ItemIndicator.C_nkeA2J.js";import"./useValueAsRef.2xtBAeIz.js";import"./usePopupTypeahead.N-EDlV0q.js";import"./resolveAriaLabelledBy.CqSGvM1m.js";import"./useControlled.B0fv6U_0.js";import"./useClick.DBeeCCR5.js";import"./getHighlightReason.sqPJj-S7.js";import"./FloatingFocusManager.Be6BBAoN.js";import"./isKeyboardOpen.CnAhUkwG.js";import"./useValueChanged.Cj_uK139.js";import"./useOpenInteractionType.hGB1pZMk.js";import"./scrollEdges.ChdwtdLR.js";import"./clamp.DyuOe9kr.js";import"./handleHiddenInputInvalid.BVmkti2x.js";import"./inertValue.BUkraOia.js";import"./CompositeList.Du0Cvh3-.js";import"./usePositioner.DG6QykfA.js";import"./DirectionContext.Clz-vAzW.js";import"./useAnchoredPopupScrollLock.BZF6fOQn.js";import"./ToolbarRootContext.CIGn2qOJ.js";import"./composite.Db-3axfj.js";import"./CSPContext.BWtDjEbE.js";import"./i18n.CPZ-1t8X.js";import"./cache.uQL3LqyE.js";import"./observe.DzVP8UbD.js";import"./framework.LDraMcyK.js";const i={tsx:`export function Greeting({ name }: { name: string }) {
  return <p className="text-lg">Hello, {name}!</p>;
}`,python:`from dataclasses import dataclass

@dataclass
class Point:
    x: float = 0.0
    y: float = 0.0

    def scaled(self, by: float) -> "Point":
        return Point(self.x * by, self.y * by)`,yaml:`name: run-test
on:
  pull_request:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5`,sql:`SELECT p.name, count(o.id) AS orders
FROM products p
LEFT JOIN orders o ON o.product_id = p.id
WHERE p.archived_at IS NULL
GROUP BY p.name
ORDER BY orders DESC
LIMIT 10;`,rust:`fn main() {
    let names = vec!["ada", "grace", "alan"];
    for (index, name) in names.iter().enumerate() {
        println!("{index}: {name}");
    }
}`};function Tt(){const[o,m]=p.useState("tsx");return r.jsxs("div",{className:"flex w-full flex-col gap-4",children:[r.jsx(e,{size:"sm",label:"Language",items:Object.keys(i).map(t=>({value:t,label:t})),value:o,onValueChange:t=>m(String(t))}),r.jsx(a,{code:i[o],language:o})]})}export{Tt as default};
