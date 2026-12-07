export default function SignPlate({svg,className=''}){return <span className={`sign-plate ${className}`} dangerouslySetInnerHTML={{__html:svg||''}}/>}
