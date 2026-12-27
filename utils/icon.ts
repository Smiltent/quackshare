

import { icon, library, IconName } from "@fortawesome/fontawesome-svg-core"
import * as s from "@fortawesome/free-solid-svg-icons"

library.add(
    s.faRightToBracket, 
    s.faGear, 
    s.faUsersGear,
    s.faHouse,
    s.faKey,
    s.faUserPlus,
    s.faFile,
    s.faChartSimple,
    s.faTrash,
    s.faDownload
)

export default function getIcon(name: string, extra: string = "") {
    const rendered = icon({ prefix: "fas", iconName: name as IconName })
    if (!rendered) return ""

    let svg = rendered.html[0]
    if (extra) {
        svg = svg.replace("<svg ", `<svg class="${extra}"`)
    }

    return svg
}