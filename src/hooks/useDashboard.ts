import { useEffect, useState } from "react"

import {

getAppointments

}

from "../services/appointments/appointments.service"

type DashboardData = {

todayAppointments:number

queueCount:number

upcomingCount:number

doctorLoad:number

}

export function useDashboard(){

const [

data,

setData

]

=

useState<DashboardData>({

todayAppointments:0,

queueCount:0,

upcomingCount:0,

doctorLoad:0

})

const [

loading,

setLoading

]

=

useState(

true

)

async function load(){

try{

setLoading(

true

)

const appointments=

await getAppointments()

const today=

appointments.filter(

(a:any)=>

new Date(

a.start_at

)

.toDateString()

===

new Date()

.toDateString()

)

setData({

todayAppointments:

today.length,

queueCount:

appointments.filter(

(a:any)=>

a.status===

"checked_in"

).length,

upcomingCount:

appointments.filter(

(a:any)=>

a.status===

"scheduled"

).length,

doctorLoad:

Math.min(

100,

appointments.length*5

)

})

}

catch(

err

){

console.error(

err

)

}

finally{

setLoading(

false

)

}

}

useEffect(

()=>{

load()

},

[]

)

return{

data,

loading,

refresh:load

}

}