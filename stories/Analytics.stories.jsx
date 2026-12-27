import { useState } from "react";
import { createAnalytics } from "@gumlark/blipit-core/analytics";
import { Example } from "./Example";

export default { title: "Core/Analytics" };
export const LocalEvents = {
  render: function LocalEvents() {
    const [on, setOn] = useState(false);
    const [count, setCount] = useState(0);
    const track = createAnalytics({
      app: "root",
      enabled: () => on,
      send: () => setCount((value) => value + 1),
    });
    return (
      <Example
        from="core/analytics"
        name="createAnalytics"
        title="Try an event locally"
        description="Turn counting on, then try a sport link. The counter only changes when the current policy allows it."
        code={
          'import { createAnalytics } from "@gumlark/blipit-core/analytics";\nconst track = createAnalytics({app:"root", enabled:canCount, send:handleEvent});\ntrack("link_clicked", {link:"legends"});'
        }
        note="This example sends nothing over the network and stores no preferences."
      >
        <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
          Count locally
        </button>
        <button type="button" onClick={() => track("link_clicked", { link: "legends" })}>
          Try baseball link
        </button>
        <p role="status">Events counted: {count}</p>
      </Example>
    );
  },
};
