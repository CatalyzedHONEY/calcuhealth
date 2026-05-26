
import { supabase } from "@/lib/supabase/client"
import { useEffect, useState } from "react"


import {
  useCreateAppointment
} from "@/hooks/useCreateAppointment"

export function AppointmentForm() {

  const [tenantId, setTenantId] =
  useState<string | null>(null)
  useEffect(() => {
  async function loadTenant() {

    const {
      data: { user }
    } =
      await supabase.auth.getUser()

    if (!user) return

    const { data } =
      await supabase
        .from("profiles")
        .select("clinic_id")
        .eq("id", user.id)
        .single()

    setTenantId(data?.clinic_id ?? null)
    console.log("LOADED TENANT:", data)
  }

  loadTenant()

}, [])

  const [form, setForm] =
    useState({

      patientId: "",

      doctorId: "",

      startAt: "",

      endAt: "",

      reason: ""

    })

  const {
    create,
    loading,
    error
  } = 
  useCreateAppointment()


  async function handleSubmit() {
  
  try {


    const {
      data: { user }
    } = await supabase.auth.getUser()
  

    

    

    await create({

      tenantId: tenantId,

      patientId:
        form.patientId,

      doctorId:
        form.doctorId,

      startAt:
        form.startAt,

      endAt:
        form.endAt,

      reason:
        form.reason

    })
    
    setForm({
    
    patientId:"",
    
    doctorId:"",
    
    startAt:"",
    
    endAt:"",
    
    reason:""
    
    })    



  } catch (err) {

    console.error(
      err
    )

  }

}

  return (

  <div className="rounded-xl border p-6">

    <h2 className="text-lg font-semibold">

      New Appointment

    </h2>

    <p className="text-sm text-muted-foreground">

      Appointment creation UI coming next

    </p>
    <div className="mt-4">

      <input
          placeholder="Doctor ID"
          value={form.doctorId}
          onChange={(e) =>
            setForm({
              ...form,
              doctorId: e.target.value
          })
          }
      />

    </div>

    <div className="mt-4">

      <input
          placeholder="Patient ID"
          value={form.patientId}
          onChange={(e) =>
            setForm({
              ...form,
              patientId: e.target.value
          })
          }
      />

    </div>

    <div className="mt-4">

      <input
          type="datetime-local"
          value={form.startAt}
          onChange={(e) =>
            setForm({
              ...form,
              startAt: e.target.value
            })
          }
      />

    </div>
    <div className="mt-4">

      <input
          type="datetime-local"
          value={form.endAt}
          onChange={(e) =>
            setForm({
              ...form,
              endAt: e.target.value
            })
          }
      />
    
    </div>

    <div className="mt-4">
        <input
          placeholder="Reason"
          value={form.reason}
          onChange={(e) =>
            setForm({
                ...form,
                reason: e.target.value
            })
          }
        />
    </div>

    <div className="mt-4">
      <button
        type="button"        
        onClick={handleSubmit}
        
        disabled={
         !tenantId ||
         !form.doctorId ||
         !form.patientId ||
         !form.startAt ||
         !form.endAt ||
         !form.reason
        }
        className="rounded-md bg-emerald-600 px-4 py-2 text-white disabled:opacity-40"
      >
        Create Appointment
      </button>
      {error && (

        <p className="mt-3 text-sm text-red-500">

          {error}

        </p>

      )}
    </div>


    </div>

)
}