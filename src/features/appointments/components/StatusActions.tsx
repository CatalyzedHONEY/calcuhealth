type Props = {
  status: string
  onMove: (next: string) => void
}

const FLOW = {

scheduled:
["checked_in"],

checked_in:
["in_consultation"],

in_consultation:
["completed"],

completed:
[],

cancelled:
[],

no_show:
[]

}

export function StatusActions({

status,

onMove

}: Props) {

const options =

FLOW[
status as keyof typeof FLOW
]

return (

<div className="flex gap-2">

{options.map(

(next) => (

<button

key={next}

onClick={()=>

onMove(
next
)

}

className="rounded bg-emerald-600 px-3 py-1 text-white"

>

Move →

{next}

</button>

)

)}

</div>

)

}