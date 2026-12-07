async function d(e,a){return fetch(`/api/workspaces/${e}/members/${a}`,{method:"DELETE"})}function c(){return{actions:["?/createToken","?/deleteWorkspace"]}}export{d as removeMember,c as component};
