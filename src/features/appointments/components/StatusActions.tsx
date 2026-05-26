import { useUpdateAppointment } from "../../../hooks/useUpdateAppointment"

type Props = {

appointmentId: string

current: string

}

export default function StatusActions({

appointmentId,

current

}: Props) {

const {

update,

loading

}

=

useUpdateAppointment()

function getNext() {

if (

current === "scheduled"

)

return "checked_in"

if (

current === "checked_in"

)

return "in_consultation"

if (

current === "in_consultation"

)

return "completed"

return null

}

const next = getNext()

if (!next)

return null

return (

<button
  type="button"
  disabled={loading}
  onClick={() => {

    console.log("UPDATING", {
      appointmentId,
      current,
      next
    })

    update(
      appointmentId,
      current,
      next
    )

  }}
  className="rounded-md bg-emerald-600 px-4 py-2 text-white"
>

  Move →

  {next}

</button>

)

}