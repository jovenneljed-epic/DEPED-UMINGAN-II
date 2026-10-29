using Microsoft.AspNetCore.Mvc;using Microsoft.EntityFrameworkCore;using DepEdSchoolCMS.Api.Data;using DepEdSchoolCMS.Api.Models;
namespace DepEdSchoolCMS.Api.Controllers;
[ApiController][Route("api/school")]
public class SchoolController(SchoolCmsDbContext db):ControllerBase{
 [HttpGet("profile")]public async Task<SchoolProfile?> Profile()=>await db.SchoolProfiles.FirstOrDefaultAsync();
 [HttpPut("profile")]public async Task<IActionResult> Update(SchoolProfile input){var p=await db.SchoolProfiles.FirstAsync();input.Id=p.Id;db.Entry(p).CurrentValues.SetValues(input);await db.SaveChangesAsync();return Ok(p);}
}
